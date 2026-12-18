#!/usr/bin/env python3
"""RETURNEE 0% 도트 시험판 — 에셋 변환기.

main/assets 의 전투용 이미지(캐릭터·크리처·배경·이펙트)를 도트풍으로 바꿔
pixel-test/assets/ 에 '같은 경로·같은 이름·같은 크기'로 저장한다.
(포즈 좌표 footY·ax·contact 등이 원본 픽셀 기준이라 크기는 반드시 유지)

변환 순서: 알파 가중 축소(블록 1개 = 최종 화면 1픽셀) → 알파 이진화 → k-means 팔레트 제한
         → 안쪽 윤곽선 어둡게 → 최근접 확대로 원본 크기 복원.

사용:  python3 pixel-test/tools/pixelize.py [--px 960] [--only 부분문자열] [--jobs 2]
"""
import argparse, os, sys, glob, time
from multiprocessing import Pool
import numpy as np
import cv2
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SRC = os.path.join(ROOT, 'main', 'assets')
DST = os.path.join(ROOT, 'pixel-test', 'assets')
LOGICAL_W = 1280.0

# (경로 패턴, 논리 배율 size) — 게임 CREATURES 의 size 값. 1 이미지 픽셀 = size 논리 픽셀
SPRITE_SIZES = [
    ('v2/dancer_', .2714), ('v2/diver_', .2714), ('v2/researcher_', .2714), ('v2/photographer_', .2714),
    ('v2/', .21),
    ('aggregate_', .54), ('death/aggregate_', .54),
    ('faceless_', .43), ('reverser_', .43), ('many_', .43),
    ('death/faceless_', .43), ('death/reverser_', .43), ('death/many_', .43),
    ('death/creature_residue', .30), ('death/aggregate_residue', .51),
    ('hound/', .20),
]
BG_DIRS = ['battle_v2/', 'battle_src/', 'battle/', 'battle_v3/', 'bg_street_', 'bg_residential_street']
FX_DIRS = ['fx/']

# 종류별 (팔레트 색 수, 윤곽 어둡기, 알파 문턱)
KIND = {
    'sprite': dict(colors=26, outline=.55, athr=.45),
    'bg':     dict(colors=36, outline=1.0, athr=.50),
    'fx':     dict(colors=14, outline=1.0, athr=.35),
    'ui':     dict(colors=18, outline=1.0, athr=.40),
}
UI_SRC = [os.path.join(ROOT, 'a2ui', 'assets'), os.path.join(ROOT, 'a2ui', 'user_assets')]
UI_DST = os.path.join(ROOT, 'pixel-test', 'ui')
def ui_block(name):
    # 아이콘은 화면에서 아주 작게(≈0.04배) 그려지므로 블록이 크고, 프레임은 ≈0.2배
    return 36.0 if name.startswith('ui_icon_') else 20.0 if 'bracket' in name else 9.0


def classify(rel):
    r = rel.replace('\\', '/')
    for p in BG_DIRS:
        if r.startswith(p):
            return 'bg', None
    for p in FX_DIRS:
        if r.startswith(p):
            return 'fx', None
    for p, sz in SPRITE_SIZES:
        if r.startswith(p):
            return 'sprite', sz
    return None, None


def kmeans_palette(rgb, mask, K, seed=7):
    pts = rgb[mask].astype(np.float32)
    if len(pts) == 0:
        return rgb
    if len(pts) > 60000:
        rng = np.random.default_rng(seed)
        pts_s = pts[rng.choice(len(pts), 60000, replace=False)]
    else:
        pts_s = pts
    K = max(2, min(K, len(np.unique(pts_s, axis=0))))
    crit = (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 24, .5)
    cv2.setRNGSeed(seed)
    _, _, cen = cv2.kmeans(pts_s, K, None, crit, 2, cv2.KMEANS_PP_CENTERS)
    out = rgb.copy()
    flat = rgb[mask].astype(np.float32)
    d = ((flat[:, None, :] - cen[None, :, :]) ** 2).sum(-1)
    out[mask] = cen[d.argmin(1)].astype(np.uint8)
    return out


def bayer_dither(rgb, mask, strength=5.0):
    h, w = rgb.shape[:2]
    m = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]], np.float32) / 16.0 - .5
    t = np.tile(m, (h // 4 + 1, w // 4 + 1))[:h, :w, None] * strength
    return np.clip(rgb.astype(np.float32) + t, 0, 255).astype(np.uint8)


def sharpen(rgb, sigma, amount=1.5):
    blur = cv2.GaussianBlur(rgb, (0, 0), sigma)
    return cv2.addWeighted(rgb, 1 + amount, blur, -amount, 0)


def despeckle(idx_rgb, mask):
    """색이 주변 4방향과 모두 다른 외톨이 픽셀을 이웃 색으로 흡수 (도트 노이즈 제거)."""
    out = idx_rgb.copy()
    h, w = mask.shape
    pad = np.pad(idx_rgb, ((1, 1), (1, 1), (0, 0)), mode='edge')
    n = [pad[0:h, 1:w+1], pad[2:h+2, 1:w+1], pad[1:h+1, 0:w], pad[1:h+1, 2:w+2]]
    same = [(n[i] == idx_rgb).all(-1) for i in range(4)]
    iso = mask & ~(same[0] | same[1] | same[2] | same[3])
    agree = (n[0] == n[1]).all(-1) & (n[0] == n[2]).all(-1) | (n[0] == n[3]).all(-1) & (n[0] == n[1]).all(-1)
    fix = iso & agree
    out[fix] = n[0][fix]
    return out


def pixelize(img, kind, block):
    arr = np.array(img.convert('RGBA'))
    H, W = arr.shape[:2]
    cfg = KIND[kind]
    sw, sh = max(8, int(round(W / block))), max(8, int(round(H / block)))
    a = arr[..., 3:4].astype(np.float32) / 255.0
    rgb0 = arr[..., :3].astype(np.float32)
    if kind in ('sprite', 'ui'):
        # 투명 영역 색이 번지지 않게 가까운 불투명 색으로 채운 뒤 선명화
        rgb0 = sharpen(rgb0, max(1.0, block * .22), 0.9)
        rgb0 = np.clip(rgb0, 0, 255)
    pm = rgb0 * a
    pm_s = cv2.resize(pm, (sw, sh), interpolation=cv2.INTER_AREA)
    a_s = cv2.resize(a[..., 0], (sw, sh), interpolation=cv2.INTER_AREA)
    rgb = np.where(a_s[..., None] > 1e-3, pm_s / np.maximum(a_s[..., None], 1e-3), 0)
    rgb = np.clip(rgb, 0, 255).astype(np.uint8)
    mask = a_s >= cfg['athr']
    if kind == 'bg':
        mask = np.ones_like(mask, bool) if arr[..., 3].min() == 255 else mask
        rgb = bayer_dither(rgb, mask, 2.5)
    f = rgb.astype(np.float32)
    mean = f[mask].mean(0) if mask.any() else f.mean((0, 1))
    f = np.clip((f - mean) * 1.12 + mean, 0, 255)
    gray = f.mean(2, keepdims=True)
    f = np.clip(gray + (f - gray) * 1.12, 0, 255)
    f = 255.0 * np.power(f / 255.0, .92 if kind == 'sprite' else 1.0)   # 어두운 톤을 아주 조금 끌어올림
    rgb = f.astype(np.uint8)
    rgb = kmeans_palette(rgb, mask, cfg['colors'])
    if kind in ('sprite', 'fx') and mask.any():
        # 구멍·외톨이 정리
        m8 = mask.astype(np.uint8)
        m8 = cv2.morphologyEx(m8, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
        m8 = cv2.morphologyEx(m8, cv2.MORPH_OPEN, np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]], np.uint8))
        mask = m8.astype(bool)
        rgb = despeckle(rgb, mask)
    out_a = mask.copy()
    if kind == 'sprite' and mask.any():
        # 바깥 1픽셀 외곽선: 붙어 있는 안쪽 색을 어둡게 한 값 (도트 캐릭터 특유의 또렷한 윤곽)
        cross = np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]], np.uint8)
        ring = cv2.dilate(mask.astype(np.uint8), cross).astype(bool) & ~mask
        m = mask[..., None].astype(np.float32)
        num = cv2.blur(rgb.astype(np.float32) * m, (3, 3)); den = cv2.blur(m, (3, 3))[..., None] if cv2.blur(m, (3, 3)).ndim == 2 else cv2.blur(m, (3, 3))
        den = np.maximum(cv2.blur(mask.astype(np.float32), (3, 3))[..., None], 1e-3)
        near = num / den
        rgb = rgb.copy()
        rgb[ring] = np.clip(near[ring] * cfg['outline'], 0, 255).astype(np.uint8)
        out_a = mask | ring
    small = np.dstack([rgb, (out_a * 255).astype(np.uint8)])
    big = cv2.resize(small, (W, H), interpolation=cv2.INTER_NEAREST)
    return Image.fromarray(big, 'RGBA'), (sw, sh)


def work_ui(path):
    img = Image.open(path)
    blk = ui_block(os.path.basename(path))
    out, grid = pixelize(img, 'ui', blk)
    os.makedirs(UI_DST, exist_ok=True)
    dst = os.path.join(UI_DST, os.path.basename(path))
    out.save(dst, 'PNG')
    return 'ui/' + os.path.basename(path), 'ok', (blk, grid, os.path.getsize(dst))


def work(args):
    rel, px = args
    if rel.startswith('@ui:'):
        return work_ui(rel[4:])
    kind, size = classify(rel)
    src = os.path.join(SRC, rel)
    dst = os.path.join(DST, rel)
    if kind is None:
        return rel, 'skip', None
    dpr = px / LOGICAL_W
    if kind == 'sprite':
        block = 1.0 / (size * dpr)
    elif kind == 'bg':
        block = 1.0 / ((LOGICAL_W / 1672.0) * dpr)
    else:
        block = 1.0 / (0.24 * dpr)
    block = max(1.5, block)
    img = Image.open(src)
    out, grid = pixelize(img, kind, block)
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    if dst.lower().endswith('.webp'):
        if kind == 'bg' and np.array(img.convert('RGBA'))[..., 3].min() == 255:
            out.convert('RGB').save(dst, 'WEBP', lossless=True, method=4)
        else:
            out.save(dst, 'WEBP', lossless=True, method=4)
    else:
        if kind == 'bg' and np.array(img.convert('RGBA'))[..., 3].min() == 255:
            out = out.convert('RGB')
        out.save(dst, 'PNG')
    return rel, 'ok', (round(block, 2), grid, os.path.getsize(dst))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--px', type=int, default=960, help='시험판 캔버스 가로 해상도(기본 960)')
    ap.add_argument('--only', default='')
    ap.add_argument('--jobs', type=int, default=2)
    a = ap.parse_args()
    files = []
    for ext in ('png', 'webp'):
        files += glob.glob(os.path.join(SRC, '**', '*.' + ext), recursive=True)
    rels = sorted(os.path.relpath(f, SRC).replace('\\', '/') for f in files)
    rels = [r for r in rels if classify(r)[0] and a.only in r]
    for d in UI_SRC:
        for f in sorted(glob.glob(os.path.join(d, '*.png'))):
            if os.path.basename(f).startswith(('ref_', '0')): continue
            if a.only in f: rels.append('@ui:' + f)
    t = time.time()
    done = 0
    with Pool(a.jobs) as p:
        for rel, st, info in p.imap_unordered(work, [(r, a.px) for r in rels]):
            done += 1
            print(f'[{done}/{len(rels)}] {rel} {st} {info}', flush=True)
    print(f'완료 {done}개 / {time.time()-t:.0f}s')


if __name__ == '__main__':
    main()
