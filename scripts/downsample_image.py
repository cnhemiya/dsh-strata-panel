#!/usr/bin/env python3
"""图像降采样：LANCZOS 重采样至目标宽度，高度等比取整。

用法：
  python3 scripts/downsample_image.py <图片路径> <目标宽度> [--out <输出路径>]

缺省 --out 时原地覆盖；输出格式随输出扩展名（png／jpg／webp，缺省 PNG），
保留 alpha 通道（JPEG 目标转 RGB）。源宽不超过目标宽度时不降采样（不放大），
报告后退出。

背景：纯 Markdown 图片无法指定显示尺寸（GitHub 仅 HTML img width 属性，
且并非所有环境生效），降采样源图是各环境显示尺寸一致的手段。开发期工具，
依赖 Pillow（仅开发期，不进运行时依赖）。本仓首用：README／DETAIL 截图
assets/images/panel.png 1265×1074 → 480×408。
"""
import argparse
import os
import sys

from PIL import Image

FORMATS = {"png": "PNG", "jpg": "JPEG", "jpeg": "JPEG", "webp": "WEBP"}


def main():
    parser = argparse.ArgumentParser(description="图像降采样（LANCZOS 重采样）")
    parser.add_argument("image", help="源图片路径")
    parser.add_argument("width", type=int, help="目标宽度（像素）；高度等比")
    parser.add_argument("--out", help="输出路径（缺省原地覆盖）")
    args = parser.parse_args()

    if args.width <= 0:
        print("目标宽度须为正整数", file=sys.stderr)
        return 1
    if not os.path.exists(args.image):
        print(f"源图片不存在：{args.image}", file=sys.stderr)
        return 1

    im = Image.open(args.image)
    w, h = im.size
    if w <= args.width:
        print(f"源宽 {w} 未超过目标 {args.width}：不降采样（不放大）")
        return 0

    nw = args.width
    nh = round(h * nw / w)
    out = im.resize((nw, nh), Image.LANCZOS)

    dest = args.out or args.image
    ext = os.path.splitext(dest)[1].lstrip(".").lower()
    fmt = FORMATS.get(ext, "PNG")
    if fmt == "JPEG" and out.mode not in ("RGB", "L"):
        out = out.convert("RGB")
    out.save(dest, format=fmt, optimize=True)
    print(f"{args.image} {w}×{h} → {dest} {nw}×{nh}（{fmt}，{os.path.getsize(dest)} 字节）")
    return 0


if __name__ == "__main__":
    sys.exit(main())