// 底图取自 Natural Earth，使用 Natural Earth 1 投影。圆点表示地区，不代表访客坐标。
async function readData(url) {
  const response = await fetch(url)
  if (!response.ok) throw new Error(response.status)
  return response.json()
}

async function showMap() {
  const map = await readData('/assets/visitor-map.json')
  const byId = id => document.getElementById(id)
  byId('grid').setAttribute('d', map.grid)
  byId('land').setAttribute('d', map.land)
  const names = new Intl.DisplayNames(['en'], {type:'region'})
  function render(counts) {
    const rows = Object.entries(counts).sort((a,b) => b[1]-a[1])
    const total = rows.reduce((sum, entry) => sum + entry[1], 0)
    byId('totals').textContent = total + ' visitors · ' + rows.length + ' regions'
    byId('points').replaceChildren()
    byId('ranking').replaceChildren()
    for (const [code, count] of rows) {
      const name = names.of(code)
      const share = count / total * 100
      const button = document.createElement('button')
      button.style.setProperty('--share', share + '%')
      button.textContent = name
      const amount = document.createElement('span')
      amount.textContent = count + ' · ' + share.toFixed(1) + '%'
      button.append(amount)
      byId('ranking').append(button)
      const dot = document.createElementNS('http://www.w3.org/2000/svg','circle')
      if (map.xy[code]) {
        const [x,y] = map.xy[code]
        dot.setAttribute('cx', x)
        dot.setAttribute('cy', y)
        dot.setAttribute('r', 6 + 13 * Math.sqrt(count / rows[0][1]))
        byId('points').append(dot)
      }
      function highlight() {
        document.querySelectorAll('#atlas .active').forEach(el => el.classList.remove('active'))
        dot.classList.add('active')
        button.classList.add('active')
        byId('selection').textContent = name + ' · ' + count + (count === 1 ? ' visitor' : ' visitors')
      }
      for (const item of [button,dot]) {
        item.onpointerenter = item.onclick = item.onfocus = highlight
      }
      if (code === rows[0][0]) highlight()
    }
    byId('atlas').hidden = false
  }
  render(await readData('/assets/visitors.json'))
  const latest = await readData('https://raw.githubusercontent.com/YuhaoCheng/yuhaocheng.github.io/visitor-data/visitors.json')
  render(latest)
}
showMap().catch(() => { /* 网络不可用时保留本地快照和统计详情链接 */ })
