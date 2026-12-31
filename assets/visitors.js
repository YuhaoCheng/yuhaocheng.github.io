// Natural Earth 等距圆柱投影，圆点表示地区中心，不代表个人坐标。
async function readData(url) {
  const response = await fetch(url)
  if (!response.ok) throw new Error(response.status)
  return response.json()
}

async function showMap() {
  const map = await readData('/assets/visitor-map.json?v=2')
  const atlas = document.getElementById('atlas')
  const points = document.getElementById('points')
  const ranking = document.getElementById('ranking')
  document.getElementById('land').setAttribute('d', map.land)
  const names = new Intl.DisplayNames(['en'], {type:'region'})
  function render(counts) {
    const rows = Object.entries(counts).sort((a,b) => b[1]-a[1])
    const total = rows.reduce((sum, entry) => sum + entry[1], 0)
    const share = Math.round(100 * (counts.CN || 0) / total)
    const metrics = [share + '%', (100-share) + '%', total.toLocaleString('en')]
    atlas.querySelectorAll('strong').forEach((el,i) => el.textContent = metrics[i])
    points.replaceChildren()
    ranking.replaceChildren()
    const occupied = []
    for (const [code,count] of rows) {
      const name = code === 'CN' ? 'Mainland China' : names.of(code)
      const tone = code === 'CN' ? 'var(--home)' : 'var(--away)'
      const button = document.createElement('button')
      button.style.setProperty('--tone', tone)
      button.textContent = name + ' · ' + count
      ranking.append(button)
      if (!map.xy[code]) continue
      const [x,y] = map.xy[code]
      const dot = document.createElementNS(points.namespaceURI,'g')
      dot.setAttribute('transform', 'translate(' + x + ' ' + y + ')')
      dot.style.color = tone
      dot.innerHTML = '<circle class="halo" r="15" fill="currentColor" opacity=".15"/><ellipse rx="12" ry="6" fill="none" stroke="currentColor"/><circle r="5" fill="currentColor" stroke="white"/>'
      points.append(dot)
      // 相邻地区错开标签，优先标注人数最多的地区。
      const label = document.createElementNS(points.namespaceURI,'g')
      const width = 182
      const left = Math.max(94, Math.min(806, x + (code === 'SG' ? 124 : 0)))
      let top = Math.max(20,y-78)
      while (occupied.some(([a,b]) => Math.abs(left-a)<width+4 && Math.abs(top-b)<44)) top += 44
      top = Math.min(top,358)
      label.innerHTML = `<path d="M0 0 V${top-y+24} L${left-x} ${top-y}" fill="none" stroke="currentColor" stroke-width="1.6"/>
        <rect x="${left-x-width/2}" y="${top-y-20}" width="${width}" height="40" rx="20" fill="#fff" stroke="currentColor"/>
        <text x="${left-x}" y="${top-y+8}" text-anchor="middle" font-size="23" fill="currentColor"></text>`
      label.querySelector('text').textContent = (code === 'CN' ? 'China' : name.length>11 ? code : name) + ' · ' + count
      const pinned = occupied.length < 4 && top < 358
      if (pinned) occupied.push([left,top])
      label.style.display = pinned ? '' : 'none'
      dot.append(label)
      function select() {
        atlas.querySelectorAll('.active').forEach(el => el.classList.remove('active'))
        atlas.querySelectorAll('[data-extra]').forEach(el => el.style.display = 'none')
        label.style.display = ''
        dot.classList.add('active')
        button.classList.add('active')
      }
      if (!pinned) label.dataset.extra = ''
      for (const item of [button,dot]) item.onpointerenter = item.onclick = item.onfocus = select
    }
    atlas.hidden = false
  }
  const initial = await readData('/assets/visitors.json?v=2')
  render(initial)
  const latest = await readData('https://raw.githubusercontent.com/YuhaoCheng/yuhaocheng.github.io/visitor-data/visitors.json')
  const sum = counts => Object.values(counts).reduce((a,b) => a+b,0)
  if (sum(latest) > sum(initial)) render(latest)
}
showMap().catch(() => { /* 网络不可用时保留本地快照和统计详情链接 */ })
