import json
import re
import sys

# 仅保留公开的国家或地区汇总，解析失败时不覆盖上次快照。
page = sys.stdin.read()
counts = {}
for row in re.split(r"</tr>", page):
    match = re.search(r'class="flag-([a-z]{2})-png".*?</u></a></font></td><td width=1%><font[^>]+>([\d,]+)</font>', row, re.S)
    if match:
        counts[match[1].upper()] = int(match[2].replace(",", ""))
if not counts:
    raise ValueError("未获取到访客分布")
print(json.dumps(counts, sort_keys=True))
