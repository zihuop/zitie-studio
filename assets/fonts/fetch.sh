#!/bin/bash
# Download OFL-licensed CJK handwriting fonts for offline use.
cd "$(dirname "$0")"
GF="https://cdn.jsdelivr.net/gh/google/fonts@main"
GF2="https://raw.githubusercontent.com/google/fonts/main"
get() { # name url...
  local out="$1"; shift
  [ -s "$out" ] && { echo "SKIP $out"; return 0; }
  for u in "$@"; do
    if curl -sfL --max-time 600 -o "$out.part" "$u"; then mv "$out.part" "$out"; echo "OK $out $(du -h "$out" | cut -f1)"; return 0; fi
    rm -f "$out.part"
  done
  echo "FAIL $out"
}
get MaShanZheng-Regular.ttf      "$GF/ofl/mashanzheng/MaShanZheng-Regular.ttf"      "$GF2/ofl/mashanzheng/MaShanZheng-Regular.ttf"
get ZhiMangXing-Regular.ttf      "$GF/ofl/zhimangxing/ZhiMangXing-Regular.ttf"      "$GF2/ofl/zhimangxing/ZhiMangXing-Regular.ttf"
get LiuJianMaoCao-Regular.ttf    "$GF/ofl/liujianmaocao/LiuJianMaoCao-Regular.ttf"  "$GF2/ofl/liujianmaocao/LiuJianMaoCao-Regular.ttf"
get LongCang-Regular.ttf         "$GF/ofl/longcang/LongCang-Regular.ttf"            "$GF2/ofl/longcang/LongCang-Regular.ttf"
get ZCOOLXiaoWei-Regular.ttf     "$GF/ofl/zcoolxiaowei/ZCOOLXiaoWei-Regular.ttf"    "$GF2/ofl/zcoolxiaowei/ZCOOLXiaoWei-Regular.ttf"
get PatrickHand-Regular.ttf      "$GF/ofl/patrickhand/PatrickHand-Regular.ttf"      "$GF2/ofl/patrickhand/PatrickHand-Regular.ttf"
get ShadowsIntoLight.ttf         "$GF/ofl/shadowsintolight/ShadowsIntoLight.ttf"    "$GF2/ofl/shadowsintolight/ShadowsIntoLight.ttf"
# LXGW WenKai (OFL) via GitHub release: resolve latest tag with plain HTTPS
TAG=$(curl -s --max-time 60 https://api.github.com/repos/lxgw/LxgwWenKai/releases/latest | grep -m1 '"tag_name"' | cut -d'"' -f4)
echo "lxgw tag=$TAG"
if [ -n "$TAG" ]; then
  get LXGWWenKai-Regular.ttf "https://github.com/lxgw/LxgwWenKai/releases/download/$TAG/LXGWWenKai-Regular.ttf"
fi
ls -la
