#!/bin/sh
exec setarch aarch64 -L qemu-x86_64 /workspace/work/blender/blender-4.2.3-linux-x64/blender -b --factory-startup "$@"
