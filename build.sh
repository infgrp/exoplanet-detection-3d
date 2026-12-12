#!/bin/bash
# lab.js = src/math.js + src/scene.js + src/look.js, 그다음 공용 틀로 index.html 을 만든다
cd "$(dirname "$0")" && cat src/math.js src/scene.js src/look.js > lab.js && py -3.12 "D:\python_projects\_labkit\mklab.py" .
