/* 혈액과 종양_혈액 — 학습 모드·해설용 그림/그래프 라이브러리
 * window.HEM_FIGURES[id] = { title, caption, kind: 'diagram'|'chart'|'table', schematic: bool, html }
 * - 모든 그림은 인라인 SVG/HTML (외부 이미지 없음, 휴대폰 너비에 맞춰 축소)
 * - 색: 범주형 고정 순서 (파랑 → 주황 → 청록 → 노랑 …), 글자는 항상 본문 잉크색
 * - 그래프의 점·막대에는 <title>을 넣어 마우스를 올리거나 길게 누르면 값이 보임
 * - "모식도"(schematic) 표시가 있는 그래프는 개념 설명용 예시 곡선이며 실제 환자 데이터가 아님
 */
(function () {
    const C = {
        blue: '#257de0', orange: '#f47230', aqua: '#00b894', yellow: '#f2a600',
        magenta: '#ee7fac', green: '#008a17', violet: '#6a4ce2', red: '#ec4647',
        ink: '#191919', sub: '#666666', grid: '#e6e8eb', axis: '#c3c9d1', soft: '#f4f6f9', gray: '#9aa3ae'
    };
    const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

    // ---------- SVG 기본 도형 ----------
    function svg(w, h, body, label) {
        return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label || '')}" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block;overflow:visible" font-size="12">${body}</svg>`;
    }
    // 여러 줄 글자 (\n 로 줄바꿈). o: size, anchor, weight, fill, lh, top(=true면 y가 첫 줄 기준)
    function T(x, y, s, o) {
        o = o || {};
        const lines = String(s).split('\n');
        const fs = o.size || 12;
        const lh = o.lh || Math.round(fs * 1.3);
        const startY = o.top ? y : y - ((lines.length - 1) * lh) / 2;
        const anchor = o.anchor || 'middle';
        const fill = o.fill || C.ink;
        const tspans = lines.map((ln, i) => {
            const bold = (o.weight === 'bold') || (o.boldFirst && i === 0);
            return `<tspan x="${x}" y="${(startY + i * lh).toFixed(1)}"${bold ? ' font-weight="700"' : ''}>${esc(ln)}</tspan>`;
        }).join('');
        return `<text text-anchor="${anchor}" dominant-baseline="middle" font-size="${fs}" fill="${fill}">${tspans}</text>`;
    }
    // 색 테두리 + 연한 바탕 상자
    function box(x, y, w, h, label, color, o) {
        o = o || {};
        const fill = o.solid ? color : color + (o.alpha || '1c');
        const r = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${o.rx == null ? 8 : o.rx}" fill="${fill}" stroke="${o.noStroke ? 'none' : color}" stroke-width="1.4"/>`;
        return r + (label ? T(x + w / 2, y + h / 2, label, { size: o.size || 11.5, boldFirst: o.boldFirst !== false, fill: o.solid ? '#fff' : C.ink, lh: o.lh }) : '');
    }
    // 화살표 (끝에 삼각형 머리를 직접 그림 — marker id 충돌 없음)
    function arrow(x1, y1, x2, y2, o) {
        o = o || {};
        const col = o.color || C.gray;
        const ang = Math.atan2(y2 - y1, x2 - x1);
        const hl = o.head || 7;
        const bx = x2 - hl * Math.cos(ang), by = y2 - hl * Math.sin(ang);
        const p1 = [bx + (hl * 0.55) * Math.sin(ang), by - (hl * 0.55) * Math.cos(ang)];
        const p2 = [bx - (hl * 0.55) * Math.sin(ang), by + (hl * 0.55) * Math.cos(ang)];
        return `<line x1="${x1}" y1="${y1}" x2="${bx.toFixed(1)}" y2="${by.toFixed(1)}" stroke="${col}" stroke-width="${o.w || 1.6}" stroke-linecap="round"/>` +
            `<polygon points="${x2},${y2} ${p1[0].toFixed(1)},${p1[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}" fill="${col}"/>`;
    }
    // 꺾인 연결선 (x1,y1 → 아래로 → x2,y2)
    function elbow(x1, y1, x2, y2, o) {
        const my = o && o.my != null ? o.my : (y1 + y2) / 2;
        return `<polyline points="${x1},${y1} ${x1},${my} ${x2},${my}" fill="none" stroke="${(o && o.color) || C.gray}" stroke-width="1.6"/>` + arrow(x2, my, x2, y2, o);
    }
    function pill(x, y, s, color, o) {
        o = o || {};
        const fs = o.size || 10.5;
        const w = o.w || Math.max(28, s.length * fs * 0.62 + 14);
        return `<rect x="${x - w / 2}" y="${y - fs * 0.95}" width="${w}" height="${fs * 1.9}" rx="${fs * 0.95}" fill="${color}"/>` + T(x, y, s, { size: fs, fill: '#fff', weight: 'bold' });
    }
    // Catmull-Rom → 부드러운 곡선 path
    function smooth(pts) {
        if (pts.length < 3) return 'M' + pts.map(p => p.join(',')).join(' L');
        let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
        for (let i = 0; i < pts.length - 1; i++) {
            const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
            const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
            const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
            d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
        }
        return d;
    }
    // 선 그래프 축 틀 (선형). 반환: {sx, sy, body}
    function frame(o) {
        const { x0, y0, w, h, xmin, xmax, ymin, ymax } = o;
        const sx = (v) => x0 + ((v - xmin) / (xmax - xmin)) * w;
        const sy = o.log
            ? (v) => y0 + h - ((Math.log10(v) - Math.log10(ymin)) / (Math.log10(ymax) - Math.log10(ymin))) * h
            : (v) => y0 + h - ((v - ymin) / (ymax - ymin)) * h;
        let b = '';
        (o.yticks || []).forEach(t => {
            const v = typeof t === 'object' ? t.v : t, lab = typeof t === 'object' ? t.l : String(t);
            b += `<line x1="${x0}" x2="${x0 + w}" y1="${sy(v).toFixed(1)}" y2="${sy(v).toFixed(1)}" stroke="${C.grid}" stroke-width="1"/>`;
            b += T(x0 - 6, sy(v), lab, { anchor: 'end', size: 10, fill: C.sub });
        });
        b += `<line x1="${x0}" x2="${x0 + w}" y1="${y0 + h}" y2="${y0 + h}" stroke="${C.axis}" stroke-width="1"/>`;
        (o.xticks || []).forEach(t => {
            const v = typeof t === 'object' ? t.v : t, lab = typeof t === 'object' ? t.l : String(t);
            b += `<line x1="${sx(v).toFixed(1)}" x2="${sx(v).toFixed(1)}" y1="${y0 + h}" y2="${y0 + h + 4}" stroke="${C.axis}"/>`;
            b += T(sx(v), y0 + h + 13, lab, { size: 10, fill: C.sub });
        });
        if (o.xlabel) b += T(x0 + w / 2, y0 + h + 30, o.xlabel, { size: 10.5, fill: C.sub });
        if (o.ylabel) b += T(x0 - 6, y0 - 12, o.ylabel, { size: 10.5, fill: C.sub, anchor: 'start' });
        return { sx, sy, body: b };
    }
    // 선 + 끝점(링 포함) + 점마다 툴팁
    function series(f, pts, color, name, o) {
        o = o || {};
        const P = pts.map(p => [f.sx(p[0]), f.sy(p[1])]);
        let b = '';
        if (o.area) {
            const base = f.sy(o.areaBase != null ? o.areaBase : 0);
            b += `<path d="${smooth(P)} L${P[P.length - 1][0].toFixed(1)},${base.toFixed(1)} L${P[0][0].toFixed(1)},${base.toFixed(1)} Z" fill="${color}" fill-opacity="0.1" stroke="none"/>`;
        }
        b += `<path d="${o.straight ? 'M' + P.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' L') : smooth(P)}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
        if (o.dots !== false) {
            pts.forEach((p, i) => {
                const lab = o.fmt ? o.fmt(p) : `${p[0]}, ${p[1]}`;
                b += `<g><title>${esc(name + ' — ' + lab)}</title><circle cx="${P[i][0].toFixed(1)}" cy="${P[i][1].toFixed(1)}" r="9" fill="transparent"/><circle cx="${P[i][0].toFixed(1)}" cy="${P[i][1].toFixed(1)}" r="${o.r || 3.5}" fill="${color}" stroke="#fff" stroke-width="2"/></g>`;
            });
        }
        return b;
    }
    function legend(x, y, items, o) {
        o = o || {};
        let b = '', cx = x;
        items.forEach(it => {
            b += `<rect x="${cx}" y="${y - 5}" width="14" height="${it.line ? 3 : 10}" rx="${it.line ? 1.5 : 3}" fill="${it.color}" transform="translate(0,${it.line ? 3.5 : 0})"/>`;
            b += T(cx + 19, y, it.name, { anchor: 'start', size: o.size || 10.5, fill: C.ink });
            cx += 19 + [...it.name].reduce((a, ch) => a + (ch.charCodeAt(0) > 0x1100 ? 1 : 0.6), 0) * (o.size || 10.5) + 16;
        });
        return b;
    }

    // ---------- HTML 표 ----------
    function table(head, rows, o) {
        o = o || {};
        const th = head.map((h, i) => `<th${i === 0 ? ' class="hf-rowh"' : ''}>${h}</th>`).join('');
        const tr = rows.map(r => `<tr>${r.map((c, i) => i === 0 ? `<th class="hf-rowh">${c}</th>` : `<td>${c}</td>`).join('')}</tr>`).join('');
        return `<div class="hf-table-wrap"><table class="hf-table${o.compact ? ' hf-compact' : ''}"><thead><tr>${th}</tr></thead><tbody>${tr}</tbody></table></div>`;
    }
    const UP = '<span class="hf-up">↑</span>', DN = '<span class="hf-dn">↓</span>', UU = '<span class="hf-up">↑↑</span>', DD = '<span class="hf-dn">↓↓</span>';
    const OK = '<span class="hf-o">✓</span>', NO = '<span class="hf-x">–</span>';

    const F = {};

    // ===== 1. 조혈 계통도 =====
    F.hematopoiesis = {
        title: '조혈 계통도 — 줄기세포에서 혈구까지, 어떤 사이토카인이 미는가',
        caption: '조혈모세포(CD34+)가 골수계·림프계 전구세포로 갈라진 뒤 각 혈구로 분화한다. 적혈구는 EPO(신장), 혈소판은 TPO(간), 호중구는 G-CSF가 핵심. 이식할 줄기세포 양은 CD34+ 세포 수로 센다.',
        kind: 'diagram',
        html: svg(420, 300,
            box(130, 8, 160, 44, '조혈모세포 (HSC)\nCD34+ · c-kit+ · CD38−', C.violet) +
            elbow(170, 52, 95, 84, { my: 66 }) + elbow(250, 52, 325, 84, { my: 66 }) +
            box(20, 84, 150, 36, '골수계 전구세포 (CMP)', C.blue) +
            box(250, 84, 150, 36, '림프계 전구세포 (CLP)', C.aqua) +
            arrow(45, 120, 45, 160) + arrow(95, 120, 95, 160) + arrow(145, 120, 145, 160) +
            box(8, 160, 74, 50, '적혈모구\n→ 적혈구', C.red, { size: 10.5 }) +
            box(86, 160, 74, 50, '거핵구\n→ 혈소판', C.orange, { size: 10.5 }) +
            box(164, 160, 74, 50, '골수모구\n→ 호중구·\n단핵구', C.blue, { size: 10.5, lh: 13 }) +
            pill(45, 228, 'EPO (신장)', C.red) + pill(123, 228, 'TPO (간)', C.orange) + pill(201, 228, 'G-CSF', C.blue) +
            arrow(285, 120, 285, 160) + arrow(325, 120, 325, 160) + arrow(365, 120, 365, 160) +
            box(258, 160, 52, 50, 'B세포\n→ 형질\n세포', C.aqua, { size: 10, lh: 12 }) +
            box(312, 160, 30, 50, 'T', C.aqua, { size: 11 }) +
            box(346, 160, 52, 50, 'NK\n세포', C.aqua, { size: 10.5 }) +
            T(210, 262, '빨간 선 위(줄기·전구세포)는 골수에만, 아래(성숙 혈구)는 말초혈액으로 나온다', { size: 10.5, fill: C.sub }) +
            T(210, 282, '→ 성인 말초혈액에 모세포·미성숙 세포가 보이면 골수 질환을 의심', { size: 10.5, fill: C.sub }),
            '조혈 계통도')
    };

    // ===== 2. 태생기 조혈 장소 =====
    (function () {
        const f = frame({ x0: 44, y0: 26, w: 356, h: 170, xmin: 0, xmax: 10, ymin: 0, ymax: 100,
            xticks: [{ v: 0, l: '수정' }, { v: 2, l: '2개월' }, { v: 4, l: '4' }, { v: 6, l: '6' }, { v: 8, l: '8' }, { v: 9, l: '출생' }],
            yticks: [{ v: 0, l: '0' }, { v: 50, l: '50' }, { v: 100, l: '100' }], ylabel: '조혈 기여(상대적 %)', xlabel: '임신 개월' });
        const fmt = (p) => `${p[0]}개월 · 상대 기여 ${p[1]}`;
        const bm = [[4, 0], [5, 15], [6, 35], [7, 60], [8, 80], [9, 95], [10, 100]];
        const lv = [[1.5, 0], [2, 30], [3, 75], [4, 90], [5, 85], [6, 65], [7, 40], [8, 20], [9, 5], [10, 0]];
        const sp = [[2.5, 0], [3.5, 15], [5, 20], [6, 15], [7, 8], [8, 3], [9, 0]];
        const ys = [[0.5, 0], [1, 70], [1.5, 90], [2, 60], [2.5, 30], [3, 5], [3.5, 0]];
        F.fetal_sites = {
            title: '태생기 조혈 장소의 이동 — 난황낭 → 간(→비장) → 골수',
            caption: '임신 1~2개월은 난황낭, 2~7개월은 간이 주역(비장은 보조), 골수 조혈은 2삼분기 초에 시작해 7~8개월 이후 주역이 된다. 출생 후 정상인은 간·비장이 조혈하지 않는다(골수섬유증 등에서만 골수외조혈).',
            kind: 'chart', schematic: true,
            html: svg(420, 268,
                '<g transform="translate(0,18)">' + f.body +
                series(f, ys, C.yellow, '난황낭', { area: true, fmt }) +
                series(f, sp, C.aqua, '비장', { area: true, fmt }) +
                series(f, lv, C.orange, '간', { area: true, fmt }) +
                series(f, bm, C.blue, '골수', { area: true, fmt }) +
                T(f.sx(1.5), f.sy(90) - 12, '난황낭', { size: 11, weight: 'bold' }) +
                T(f.sx(4), f.sy(90) - 12, '간', { size: 11, weight: 'bold' }) +
                T(f.sx(5), f.sy(20) - 12, '비장', { size: 11, weight: 'bold' }) +
                T(f.sx(9.3), f.sy(100) - 12, '골수', { size: 11, weight: 'bold' }) +
                '</g>' + legend(48, 8, [{ name: '골수', color: C.blue }, { name: '간', color: C.orange }, { name: '비장', color: C.aqua }, { name: '난황낭', color: C.yellow }]),
                '태생기 조혈 장소 그래프')
        };
    })();

    // ===== 3. 헤모글로빈 사슬 전환 =====
    (function () {
        const f = frame({ x0: 44, y0: 26, w: 356, h: 170, xmin: 0, xmax: 15, ymin: 0, ymax: 100,
            xticks: [{ v: 0, l: '수정' }, { v: 3, l: '3개월' }, { v: 6, l: '6' }, { v: 9, l: '출생' }, { v: 12, l: '생후 3개월' }, { v: 15, l: '6개월' }],
            yticks: [{ v: 0, l: '0' }, { v: 50, l: '50' }, { v: 100, l: '100%' }], ylabel: 'α와 짝을 이루는 사슬의 비율', xlabel: '' });
        const fmt = (p) => `${p[0] <= 9 ? '수정 후 ' + p[0] + '개월' : '생후 ' + (p[0] - 9) + '개월'} · ${p[1]}%`;
        const beta = [[1, 0], [3, 5], [6, 8], [7.5, 12], [8.5, 25], [9, 30], [10, 60], [12, 90], [15, 97]];
        const gam = [[0.5, 10], [1.5, 30], [2, 70], [3, 92], [6, 92], [7.5, 88], [8.5, 75], [9, 70], [10, 40], [12, 10], [15, 2]];
        const eps = [[0.5, 85], [1, 90], [1.5, 70], [2, 30], [2.5, 5], [3, 0]];
        F.hb_switch = {
            title: '헤모글로빈 사슬 전환 — HbF(α2γ2)에서 HbA(α2β2)로',
            caption: '태아는 γ사슬(HbF)이 주역 — 산소 친화도가 높아 태반에서 산소를 끌어온다. 출생 시 HbF 약 70%·HbA 약 30%, 생후 6~12개월이면 HbF는 2% 미만. 그래서 β사슬 질환(겸상·β지중해빈혈)은 생후 수개월 뒤에야 증상이 나타난다.',
            kind: 'chart', schematic: true,
            html: svg(420, 268,
                '<g transform="translate(0,18)">' + f.body +
                `<line x1="${f.sx(9)}" x2="${f.sx(9)}" y1="26" y2="196" stroke="${C.axis}" stroke-width="1"/>` +
                series(f, eps, C.aqua, 'ε(배아형)', { fmt }) +
                series(f, gam, C.orange, 'γ(HbF)', { fmt }) +
                series(f, beta, C.blue, 'β(HbA)', { fmt }) +
                T(f.sx(4.5), f.sy(92) - 12, 'γ → HbF', { size: 11, weight: 'bold' }) +
                T(f.sx(13.6), f.sy(97) - 12, 'β → HbA', { size: 11, weight: 'bold' }) +
                T(f.sx(1.2), f.sy(90) - 12, 'ε', { size: 11, weight: 'bold' }) +
                T(f.sx(9) - 5, f.sy(50), '출생: HbF ~70%\nHbA ~30%', { size: 10, anchor: 'end', fill: C.sub }) +
                '</g>' + legend(48, 8, [{ name: 'β (HbA)', color: C.blue }, { name: 'γ (HbF)', color: C.orange }, { name: 'ε (배아형)', color: C.aqua }]),
                '헤모글로빈 사슬 전환 그래프')
        };
    })();

    // ===== 4. 영아의 생리적 빈혈 =====
    (function () {
        const f = frame({ x0: 44, y0: 26, w: 356, h: 170, xmin: 0, xmax: 20, ymin: 6, ymax: 18,
            xticks: [0, 4, 8, 12, 16, { v: 20, l: '20주' }], yticks: [6, 9, 12, 15, { v: 18, l: '18' }],
            ylabel: 'Hb (g/dL)', xlabel: '생후 주수' });
        const fmt = (p) => `생후 ${p[0]}주 · Hb ${p[1]} g/dL`;
        const term = [[0, 17], [2, 16], [4, 14], [6, 12.2], [8, 11.2], [10, 10.8], [12, 11], [16, 11.7], [20, 12.2]];
        const pre = [[0, 16], [2, 13.5], [4, 10.5], [6, 8.5], [8, 8.6], [10, 9.3], [14, 10.4], [20, 11.2]];
        F.physio_anemia = {
            title: '영아의 생리적 빈혈 — 왜 생후 2~3개월에 Hb가 바닥을 찍나',
            caption: '출생하면 폐호흡으로 산소포화도가 ~50% → 95% 이상으로 뛰어 EPO 분비가 멈춘다 → 적혈구 생성이 쉬는 동안 HbF 적혈구가 수명을 다해 Hb가 떨어진다. 만삭아는 약 8~12주에 9~11 g/dL로 최저(치료 불필요, 관찰), 미숙아는 더 일찍·더 깊게 떨어진다(심하면 수혈·rEPO).',
            kind: 'chart', schematic: true,
            html: svg(420, 250,
                f.body +
                `<rect x="${f.sx(8)}" y="26" width="${f.sx(12) - f.sx(8)}" height="170" fill="${C.blue}" fill-opacity="0.07"/>` +
                T((f.sx(8) + f.sx(12)) / 2, 36, '만삭아 최저점', { size: 10, fill: C.sub }) +
                series(f, term, C.blue, '만삭아', { fmt }) +
                series(f, pre, C.orange, '미숙아', { fmt }) +
                T(f.sx(17.5), f.sy(12.2) - 12, '만삭아', { size: 11, weight: 'bold' }) +
                T(f.sx(6), f.sy(8.5) + 16, '미숙아 (더 이르고 깊게)', { size: 11, weight: 'bold' }) +
                T(f.sx(2.6), f.sy(16.2) - 4, 'SaO₂↑ → EPO↓', { size: 10.5, anchor: 'start', fill: C.sub }) +
                legend(250, 12, [{ name: '만삭아', color: C.blue }, { name: '미숙아', color: C.orange }]),
                '생리적 빈혈 Hb 곡선')
        };
    })();

    // ===== 5. 검사 튜브 =====
    (function () {
        function tube(x, cap, name, sub, uses) {
            return `<rect x="${x + 28}" y="14" width="44" height="16" rx="4" fill="${cap}"/>` +
                `<path d="M${x + 32},30 L${x + 32},118 Q${x + 32},134 ${x + 50},134 Q${x + 68},134 ${x + 68},118 L${x + 68},30 Z" fill="#fff" stroke="${C.axis}" stroke-width="1.4"/>` +
                `<path d="M${x + 33},70 L${x + 33},118 Q${x + 33},133 ${x + 50},133 Q${x + 67},133 ${x + 67},118 L${x + 67},70 Z" fill="${C.red}" fill-opacity="0.75"/>` +
                T(x + 50, 152, name, { size: 12, weight: 'bold' }) + T(x + 50, 168, sub, { size: 10, fill: C.sub }) +
                T(x + 50, 196, uses, { size: 10.5, top: true, lh: 15 });
        }
        F.tubes = {
            title: '검사 튜브와 항응고제 — 무슨 검사를 어느 튜브에',
            caption: 'CBC·감별계산은 EDTA(가장 강력, Ca²⁺ 킬레이트), 응고검사는 3.2% 구연산나트륨(혈액:항응고제 = 9:1을 정확히), 동맥혈가스는 헤파린. EDTA 혈액을 다른 튜브로 옮기면 칼륨이 가짜로 높게 나오고, EDTA는 가성혈소판감소증(혈소판 응집)의 원인이다.',
            kind: 'diagram',
            html: svg(420, 290,
                tube(10, C.violet, 'EDTA', '보라 뚜껑', 'CBC · 백혈구 감별\nESR · HbA1c\n체액 세포 · NH₄⁺\n⚠ 가성혈소판감소') +
                tube(150, '#7fb4ee', '구연산나트륨', '하늘 뚜껑 · 9:1', 'PT · aPTT\n모든 응고검사\n혈소판 기능검사\n헌혈백(CPDA-1)') +
                tube(290, C.green, '헤파린', '초록 뚜껑', '동맥혈가스(ABGA)\n삼투압취약성\n관절액 세포·결정\n가성혈소판 재검'),
                '검사 튜브와 항응고제')
        };
    })();

    // ===== 6. MCV 빈혈 분류 =====
    F.mcv_algorithm = {
        title: '빈혈 접근 알고리즘 — MCV로 먼저 3갈래, 그다음 망상적혈구',
        caption: '빈혈(WHO: 남 <13, 여 <12, 임신부 <11 g/dL)을 보면 MCV로 크기를 먼저 나누고, 정구성이면 망상적혈구(RPI)로 "골수가 일을 하는가"를 본다. RPI ≥2.5면 골수는 정상 — 출혈·용혈, <2.5면 생산 장애.',
        kind: 'diagram',
        html: svg(420, 330,
            box(150, 6, 120, 34, '빈혈 (Hb↓)', C.violet) +
            arrow(210, 40, 210, 58) + box(150, 58, 120, 30, 'MCV는?', C.gray, { alpha: '24' }) +
            elbow(170, 88, 70, 118, { my: 102 }) + arrow(210, 88, 210, 118) + elbow(250, 88, 350, 118, { my: 102 }) +
            box(6, 118, 128, 40, '소구성 <80 fL\n(저색소, MCH<27)', C.blue) +
            box(146, 118, 128, 40, '정구성 80~100', C.aqua) +
            box(286, 118, 128, 40, '대구성 >100 fL', C.orange) +
            T(70, 168, '• 철결핍빈혈(IDA)\n• 지중해빈혈\n• 만성질환빈혈 일부\n• 철적모구빈혈', { size: 10.5, anchor: 'middle', top: true, lh: 15 }) +
            arrow(210, 158, 210, 176) + box(150, 176, 120, 30, '망상적혈구 · RPI', C.gray, { alpha: '24' }) +
            elbow(175, 206, 175, 232, { my: 218 }) + elbow(245, 206, 245, 232, { my: 218 }) +
            box(140, 232, 68, 44, 'RPI ≥2.5\n출혈·용혈', C.aqua, { size: 10.5 }) +
            box(212, 232, 68, 44, 'RPI <2.5\n생산 장애', C.aqua, { size: 10.5 }) +
            T(210, 290, '만성질환·신부전(EPO↓)\n골수부전(AA)·골수침윤', { size: 10.5, top: true, lh: 15 }) +
            elbow(320, 158, 320, 176, { my: 166 }) +
            box(290, 176, 124, 40, '거대적모구성\nB12 · 엽산 결핍', C.orange, { size: 10.5 }) +
            box(290, 224, 124, 40, '비거대적모구성', C.orange, { size: 10.5 }) +
            T(352, 278, '간질환·알코올\n갑상선저하·MDS\n망상적혈구↑', { size: 10.5, top: true, lh: 15 }),
            'MCV에 따른 빈혈 분류 흐름도')
    };

    // ===== 7. 망상적혈구 보정과 RPI =====
    F.rpi = {
        title: '망상적혈구 두 번 보정 — 보정 망상적혈구 → RPI',
        caption: '① 빈혈이면 전체 적혈구가 줄어 망상적혈구 %가 부풀려 보이므로 Hct/45를 곱하고, ② 빈혈이 심할수록 미성숙 망상적혈구가 일찍 나와 말초에 오래 머무르므로 성숙시간 보정인자로 한 번 더 나눈다. RPI 2.5가 기준선(7 and 9 rule로 보정인자 암기).',
        kind: 'diagram',
        html: svg(420, 250,
            box(8, 14, 118, 50, '망상적혈구 %\n(측정값)', C.blue) + arrow(126, 39, 150, 39) +
            box(150, 14, 118, 50, '보정 망상적혈구\n= % × Hct/45', C.blue) + arrow(268, 39, 292, 39) +
            box(292, 14, 120, 50, 'RPI = 보정값\n÷ 성숙시간', C.violet) +
            T(210, 86, '성숙시간 보정인자 (Hct에 따라)', { size: 11, weight: 'bold' }) +
            [['45%', '1.0'], ['35%', '1.5'], ['25%', '2.0'], ['15%', '2.5']].map((r, i) =>
                box(40 + i * 88, 98, 78, 40, 'Hct ' + r[0] + '\n÷ ' + r[1], C.gray, { alpha: '1a', size: 11 })).join('') +
            box(40, 156, 160, 44, 'RPI ≥ 2.5\n골수 반응 정상 → 용혈·출혈', C.aqua, { size: 10.5 }) +
            box(220, 156, 160, 44, 'RPI < 2.5\n생산 장애(저증식성)', C.orange, { size: 10.5 }) +
            T(210, 222, '예) 망상 9%, Hct 25% → 9 × 25/45 = 5% → ÷ 2.0 = RPI 2.5', { size: 11, fill: C.ink }) +
            T(210, 240, '"7 and 9 rule": Hct 25 근처는 보정 2.0, 15 근처는 2.5', { size: 10, fill: C.sub }),
            '망상적혈구 보정과 RPI 계산')
    };

    // ===== 8. 철 흡수와 hepcidin =====
    F.iron_hepcidin = {
        title: '철의 흐름과 hepcidin — 철 조절의 단 하나의 스위치',
        caption: 'Hepcidin(간)은 ferroportin(철을 세포 밖으로 내보내는 유일한 통로)을 분해한다 → 장 흡수도, 대식세포의 재활용 철 방출도 막힌다. 염증(IL-6)에서 hepcidin↑ → 혈청 철↓·ferritin↑(만성질환빈혈). 철결핍·빈혈·저산소(erythroferrone)에서는 hepcidin↓.',
        kind: 'diagram',
        html: svg(420, 300,
            box(6, 10, 120, 46, '음식 철\nFe³⁺ → Fe²⁺', C.gray, { alpha: '22', size: 11 }) +
            T(66, 66, '위산·비타민C·DcytB가 환원', { size: 9.5, fill: C.sub }) +
            arrow(66, 74, 66, 96) +
            box(6, 96, 120, 64, '십이지장 장세포\nDMT1로 흡수\n(ferritin으로 저장)', C.blue, { size: 11 }) +
            box(98, 168, 56, 22, 'FPN', C.orange, { solid: true, size: 10.5 }) +
            arrow(126, 150, 160, 176, { color: C.orange }) +
            box(160, 150, 110, 52, '혈장 transferrin\n(Tf-Fe³⁺)', C.aqua, { size: 11 }) +
            arrow(270, 176, 300, 176, { color: C.aqua }) +
            box(300, 150, 114, 52, '골수 적모구\nTfR로 섭취 → Hb', C.red, { size: 11 }) +
            box(300, 228, 114, 56, '대식세포 (비장)\n노화 적혈구 철\n재활용 (하루 ~20mg)', C.violet, { size: 10.5, lh: 13 }) +
            box(250, 236, 44, 22, 'FPN', C.orange, { solid: true, size: 10.5 }) +
            arrow(300, 240, 230, 204, { color: C.orange }) +
            box(160, 10, 120, 50, 'Hepcidin (간)', C.magenta, { size: 12 }) +
            `<path d="M200,60 C170,110 140,150 130,170" fill="none" stroke="${C.magenta}" stroke-width="2"/>` +
            `<path d="M240,60 C270,150 270,215 262,236" fill="none" stroke="${C.magenta}" stroke-width="2"/>` +
            T(150, 112, '⊣ 분해', { size: 10.5, weight: 'bold', fill: C.ink }) +
            T(280, 112, '⊣ 분해', { size: 10.5, weight: 'bold', fill: C.ink, anchor: 'start' }) +
            T(296, 22, '↑ 염증(IL-6), 철 과잉', { size: 10, anchor: 'start', fill: C.ink }) +
            T(296, 40, '↓ 철결핍, 빈혈, 저산소,\n  EPO(erythroferrone)', { size: 10, anchor: 'start', fill: C.ink, top: true, lh: 13 }) +
            T(80, 230, '하루 흡수 1~2mg\n= 하루 손실량\n(배출 경로 없음 →\n흡수에서만 조절)', { size: 10, top: true, lh: 13, fill: C.sub }),
            '철 흡수와 hepcidin 조절')
    };

    // ===== 9. 철결핍 단계 =====
    (function () {
        const f = frame({ x0: 44, y0: 28, w: 316, h: 160, xmin: 0, xmax: 3, ymin: 0, ymax: 100,
            xticks: [{ v: 0, l: '정상' }, { v: 1, l: '① 저장철 고갈' }, { v: 2, l: '② 철결핍 조혈' }, { v: 3, l: '③ 철결핍빈혈' }],
            yticks: [{ v: 0, l: '0' }, { v: 50, l: '50' }, { v: 100, l: '100' }], ylabel: '정상 대비 (%)' });
        const st = ['정상', '저장철 고갈', '철결핍 조혈', '철결핍빈혈'];
        const fmt = (p) => `${st[p[0]]} · 정상 대비 ${p[1]}%`;
        F.ida_stages = {
            title: '철결핍의 진행 순서 — ferritin이 제일 먼저, Hb는 제일 늦게',
            caption: '① 저장철(ferritin)이 먼저 바닥나고 → ② 혈청 철·트랜스페린 포화도가 떨어지며(TIBC·sTfR↑) → ③ 마지막에 Hb·MCV가 떨어진다. 그래서 ferritin이 정상인(염증 없는) IDA는 없다 — 단, 염증이 있으면 ferritin이 가짜로 정상~높게 나온다.',
            kind: 'chart', schematic: true,
            html: svg(420, 258,
                '<g transform="translate(0,18)">' + f.body +
                series(f, [[0, 100], [1, 25], [2, 10], [3, 5]], C.blue, 'Ferritin(저장철)', { fmt, straight: true }) +
                series(f, [[0, 100], [1, 95], [2, 45], [3, 25]], C.orange, '트랜스페린 포화도', { fmt, straight: true }) +
                series(f, [[0, 100], [1, 100], [2, 96], [3, 70]], C.aqua, 'Hb·MCV', { fmt, straight: true }) +
                T(f.sx(3) + 6, f.sy(5), 'Ferritin', { size: 10.5, anchor: 'start', weight: 'bold' }) +
                T(f.sx(3) + 6, f.sy(25), 'Tsat', { size: 10.5, anchor: 'start', weight: 'bold' }) +
                T(f.sx(3) + 6, f.sy(70), 'Hb·MCV', { size: 10.5, anchor: 'start', weight: 'bold' }) +
                '</g>' + legend(48, 8, [{ name: 'Ferritin', color: C.blue }, { name: '트랜스페린 포화도', color: C.orange }, { name: 'Hb·MCV', color: C.aqua }]),
                '철결핍 단계별 검사 변화')
        };
    })();

    // ===== 10. 철분 치료 반응 =====
    (function () {
        const fA = frame({ x0: 44, y0: 26, w: 340, h: 80, xmin: 0, xmax: 42, ymin: 0, ymax: 8,
            xticks: [], yticks: [0, 4, { v: 8, l: '8%' }], ylabel: '망상적혈구 (%)' });
        const fB = frame({ x0: 44, y0: 136, w: 340, h: 80, xmin: 0, xmax: 42, ymin: 7, ymax: 13,
            xticks: [0, 7, 14, 21, 28, 35, { v: 42, l: '42일' }], yticks: [7, 10, { v: 13, l: '13' }], ylabel: 'Hb (g/dL)', xlabel: '경구 철 투여 후 일수' });
        const fr = (p) => `${p[0]}일 · 망상적혈구 ${p[1]}%`, fh = (p) => `${p[0]}일 · Hb ${p[1]} g/dL`;
        F.iron_response = {
            title: '철분 치료 반응 — 망상적혈구는 5~10일에 정점, Hb는 그 뒤에',
            caption: '치료 효과는 1달 이내엔 망상적혈구(5~10일 정점), 1달 이후엔 Hb(2~3주에 약 1~2 g/dL 상승)로 본다. 4~6주에 Hb가 1 g/dL 이상 오르지 않으면 실패 → 복용법·흡수(위절제, PPI, H. pylori)·지속 출혈·오진(만성질환빈혈, 지중해빈혈)을 점검. Hb가 정상이 돼도 저장철을 채우려고 3~6개월(소아 2~3개월) 더 먹인다.',
            kind: 'chart', schematic: true,
            html: svg(420, 262,
                fA.body + `<rect x="${fA.sx(5)}" y="26" width="${fA.sx(10) - fA.sx(5)}" height="80" fill="${C.blue}" fill-opacity="0.08"/>` +
                series(fA, [[0, 1], [4, 2], [7, 5.2], [10, 6], [14, 4], [21, 2.6], [28, 2], [42, 1.8]], C.blue, '망상적혈구', { fmt: fr }) +
                T(fA.sx(10) + 8, fA.sy(6.5), '5~10일 정점', { size: 10.5, anchor: 'start', weight: 'bold' }) +
                fB.body +
                series(fB, [[0, 8], [7, 8.2], [14, 9], [21, 10.1], [28, 11], [35, 11.8], [42, 12.4]], C.orange, 'Hb', { fmt: fh }) +
                T(fB.sx(21) - 6, fB.sy(10.1) - 14, '2~3주에 ~1~2 g/dL↑', { size: 10.5, anchor: 'end', weight: 'bold' }),
                '철분 치료 후 망상적혈구와 Hb 변화')
        };
    })();

    // ===== 11. 소구성 빈혈 감별표 =====
    F.microcytic_ddx = {
        title: '소구성 빈혈 감별 — IDA vs 만성질환빈혈 vs 지중해빈혈',
        caption: '세 질환 모두 MCV가 작지만 철 지표가 다르다. 핵심은 ferritin(저장철)과 TIBC(트랜스페린 양). 만성질환빈혈은 hepcidin이 철을 "가둬서" 혈청 철은 낮지만 저장철은 충분하다.',
        kind: 'table',
        html: table(['', '철결핍빈혈', '만성질환빈혈', '지중해빈혈 trait'], [
            ['혈청 철', DN, DN, '정상'],
            ['TIBC (트랜스페린)', UP, DN + ' ~정상', '정상'],
            ['트랜스페린 포화도', DN + ' (<16%)', DN + ' ~정상', '정상'],
            ['Ferritin (저장철)', DN + ' (<15~30)', '정상~' + UP, '정상~' + UP],
            ['sTfR', UP, '정상', UP],
            ['RDW', UP, '정상', '정상'],
            ['MCV', '감소(빈혈 정도 비례)', '정상~경도 감소', '매우 작음 (빈혈은 경미)'],
            ['Mentzer (MCV/RBC)', '>13', '–', '<13 (RBC 수 많음)'],
            ['확진·다음 단계', '원인 찾기 (위장관 출혈!)', '기저 염증 치료', 'Hb 전기영동 (HbA2↑ β-thal)']
        ])
    };

    // ===== 12. B12·엽산 대사 =====
    F.b12_folate = {
        title: 'B12와 엽산 — 같은 반응에서 만나는 한 몸',
        caption: 'B12는 메틸-THF의 메틸기를 호모시스테인에 넘겨(메티오닌 합성효소) THF를 되살린다 → B12가 없으면 엽산이 메틸-THF로 갇혀(folate trap) DNA 합성(thymidine)이 막혀 거대적모구가 된다. B12만 쓰는 두 번째 반응(MMA → succinyl-CoA)이 있어 MMA↑·신경증상은 B12 결핍에서만.',
        kind: 'diagram',
        html: svg(420, 290,
            box(10, 14, 120, 40, '메틸-THF', C.orange) +
            box(290, 14, 120, 40, 'THF', C.orange) +
            arrow(130, 34, 290, 34, { color: C.orange, w: 2 }) +
            box(160, 62, 100, 30, 'B12 필요', C.violet, { size: 11 }) +
            box(10, 106, 120, 40, '호모시스테인', C.blue) +
            box(290, 106, 120, 40, '메티오닌', C.blue) +
            arrow(130, 126, 290, 126, { color: C.blue, w: 2 }) +
            T(210, 112, '메티오닌 합성효소', { size: 10.5, fill: C.sub }) +
            arrow(350, 54, 350, 72) + box(300, 72, 112, 28, 'DNA 합성 (dTMP)', C.aqua, { size: 10.5 }) +
            box(10, 176, 150, 40, '메틸말론산-CoA (MMA)', C.blue, { size: 11 }) +
            box(260, 176, 150, 40, '숙시닐-CoA', C.blue, { size: 11 }) +
            arrow(160, 196, 260, 196, { color: C.blue, w: 2 }) +
            box(178, 160, 64, 24, 'B12만', C.violet, { size: 10.5 }) +
            T(210, 234, '결핍 시 검사', { size: 11, weight: 'bold' }) +
            box(20, 246, 180, 36, 'B12 결핍: Hcy↑ · MMA↑\n+ 신경증상(아급성 연합변성)', C.violet, { size: 10.5 }) +
            box(220, 246, 180, 36, '엽산 결핍: Hcy↑ · MMA 정상\n신경증상 없음', C.orange, { size: 10.5 }),
            'B12와 엽산 대사 경로')
    };

    // ===== 13. 혈관내 vs 혈관외 용혈 =====
    F.hemolysis = {
        title: '용혈 — 혈관 안에서 터지나, 비장에서 먹히나',
        caption: '공통 소견: 망상적혈구↑, 간접 빌리루빈↑, LDH↑, haptoglobin↓. 혈관내 용혈은 혈장에 자유 Hb가 나와 혈색소뇨·헤모시데린뇨가 생기고 LDH가 매우 높다(10배 이상). 혈관외 용혈은 비장 대식세포가 먹어서 비장비대·담석(색소성)이 특징.',
        kind: 'diagram',
        html: svg(420, 300,
            box(6, 8, 200, 34, '혈관내 용혈', C.red, { size: 12.5 }) +
            box(214, 8, 200, 34, '혈관외 용혈', C.blue, { size: 12.5 }) +
            T(106, 56, '혈관 안에서 적혈구 파괴', { size: 10.5, fill: C.sub }) +
            T(314, 56, '비장·간 대식세포가 포식', { size: 10.5, fill: C.sub }) +
            T(14, 76, '• 자유 Hb → haptoglobin 소모\n• 혈색소뇨(콜라색 소변)\n• 헤모시데린뇨\n• LDH 매우↑, 혈장 Hb↑', { size: 10.5, anchor: 'start', top: true, lh: 16 }) +
            T(222, 76, '• 비장비대\n• 간접 빌리루빈↑ → 황달\n• 색소성 담석\n• 구상적혈구(PBS)', { size: 10.5, anchor: 'start', top: true, lh: 16 }) +
            box(6, 148, 200, 70, '예) PNH · G6PD 결핍\nABO 부적합 수혈 · PCH\nTTP/HUS(분열적혈구)\n인공판막', C.red, { boldFirst: false, size: 10.5, lh: 14 }) +
            box(214, 148, 200, 70, '예) 유전구상적혈구증\n온난 AIHA(IgG)\n겸상적혈구 · 지중해빈혈\n비장기능항진', C.blue, { boldFirst: false, size: 10.5, lh: 14 }) +
            box(40, 236, 340, 56, '공통: 망상적혈구↑ · 간접 빌리루빈↑ · LDH↑ · haptoglobin↓\n소변 urobilinogen↑ · hemopexin↓ · methemalbumin↑\n(Coombs 양성 = 면역성 → AIHA, 음성 = 막·효소·PNH·기계적)', C.violet, { size: 10.5, lh: 15 }),
            '혈관내 용혈과 혈관외 용혈 비교')
    };

    // ===== 14. PNH =====
    F.pnh = {
        title: 'PNH — GPI 닻이 없어 보체 방패를 잃은 적혈구',
        caption: '조혈모세포의 PIGA 변이 → GPI 닻이 안 만들어져 CD55(DAF)·CD59(MIRL)가 세포 표면에 못 붙는다 → 보체 MAC(C5b-9)이 막에 구멍 → 혈관내 용혈(밤사이 혈색소뇨), Coombs 음성. 사망 원인 1위는 정맥혈전증(간정맥·복강). 진단은 유세포분석(CD55/CD59 결손, FLAER), 치료는 anti-C5(eculizumab·ravulizumab), 완치는 동종이식.',
        kind: 'diagram',
        html: svg(420, 260,
            T(105, 14, '정상 적혈구', { size: 12, weight: 'bold' }) + T(315, 14, 'PNH 적혈구', { size: 12, weight: 'bold' }) +
            `<rect x="10" y="120" width="190" height="20" rx="4" fill="${C.red}" fill-opacity="0.2"/>` +
            `<rect x="220" y="120" width="190" height="20" rx="4" fill="${C.red}" fill-opacity="0.2"/>` +
            T(105, 130, '세포막', { size: 10, fill: C.sub }) + T(365, 130, '세포막', { size: 10, fill: C.sub }) +
            `<line x1="60" y1="120" x2="60" y2="88" stroke="${C.violet}" stroke-width="2.5"/>` + box(32, 62, 56, 26, 'CD55', C.violet, { size: 10.5 }) +
            `<line x1="150" y1="120" x2="150" y2="88" stroke="${C.violet}" stroke-width="2.5"/>` + box(122, 62, 56, 26, 'CD59', C.violet, { size: 10.5 }) +
            T(105, 104, 'GPI 닻', { size: 10, fill: C.sub }) +
            T(105, 36, '보체 활성 차단 → 보호', { size: 10.5 }) +
            box(250, 60, 130, 30, 'MAC (C5b-9)', C.orange, { size: 11 }) +
            arrow(315, 90, 315, 120, { color: C.orange, w: 2 }) +
            `<circle cx="315" cy="130" r="8" fill="#fff" stroke="${C.orange}" stroke-width="2"/>` +
            T(315, 36, 'GPI 없음(PIGA 변이) → 막에 구멍', { size: 10.5 }) +
            T(105, 160, '용혈 없음', { size: 11, weight: 'bold' }) +
            T(315, 160, '혈관내 용혈 · Coombs 음성', { size: 11, weight: 'bold' }) +
            box(10, 182, 400, 70, '임상 3요소: 혈관내 용혈(혈색소뇨) · 혈전(사망 원인 1위) · 골수부전(AA와 동반)\n진단: 유세포분석 CD55/CD59 결손(FLAER) · 치료: eculizumab(anti-C5)\n완치: 동종 조혈모세포이식 · 소변 헤모시데린 양성', C.violet, { size: 10.5, lh: 16, boldFirst: false }),
            'PNH 병태생리')
    };

    // ===== 15. 응고 cascade =====
    F.coag_cascade = {
        title: '응고 연쇄반응과 PT·aPTT — 약은 어디를 막나',
        caption: 'aPTT = 내인계(XII·XI·IX·VIII) + 공통계, PT = 외인계(VII) + 공통계(X·V·II·I). VII 반감기가 가장 짧아 와파린·비타민 K 결핍·간질환 초기엔 PT부터 늘어난다. 헤파린은 항트롬빈과 함께 IIa·Xa를 억제 → aPTT로 감시, 와파린은 II·VII·IX·X 합성 억제 → PT(INR 2~3)로 감시.',
        kind: 'diagram',
        html: svg(420, 330,
            `<rect x="6" y="6" width="150" height="160" rx="10" fill="${C.blue}" fill-opacity="0.06" stroke="${C.blue}" stroke-width="1"/>` +
            T(81, 20, '내인계 → aPTT', { size: 11, weight: 'bold' }) +
            box(36, 32, 90, 26, 'XII', C.blue, { size: 11 }) + arrow(81, 58, 81, 70) +
            box(36, 70, 90, 26, 'XI', C.blue, { size: 11 }) + arrow(81, 96, 81, 108) +
            box(36, 108, 90, 26, 'IX (+VIII)', C.blue, { size: 11 }) +
            `<rect x="264" y="6" width="150" height="110" rx="10" fill="${C.orange}" fill-opacity="0.06" stroke="${C.orange}" stroke-width="1"/>` +
            T(339, 20, '외인계 → PT', { size: 11, weight: 'bold' }) +
            box(276, 32, 126, 26, '조직인자(TF)', C.orange, { size: 11 }) + arrow(339, 58, 339, 70) +
            box(294, 70, 90, 26, 'VII', C.orange, { size: 11 }) +
            `<rect x="120" y="150" width="180" height="172" rx="10" fill="${C.aqua}" fill-opacity="0.06" stroke="${C.aqua}" stroke-width="1"/>` +
            T(210, 314, '공통계 (PT·aPTT 둘 다)', { size: 10.5, weight: 'bold' }) +
            arrow(81, 134, 170, 168) + arrow(339, 96, 250, 168) +
            box(165, 168, 90, 26, 'X (+V)', C.aqua, { size: 11 }) + arrow(210, 194, 210, 208) +
            box(145, 208, 130, 26, 'II → 트롬빈(IIa)', C.aqua, { size: 11 }) + arrow(210, 234, 210, 248) +
            box(145, 248, 130, 26, '섬유소원(I) → 섬유소', C.aqua, { size: 10.5 }) + arrow(210, 274, 210, 286) +
            T(210, 296, 'XIII: 섬유소 안정화', { size: 10, fill: C.sub }) +
            box(4, 196, 112, 48, '헤파린 + 항트롬빈\n⊣ IIa, Xa → aPTT', C.violet, { size: 10, lh: 13 }) +
            box(4, 252, 112, 62, 'DOAC\n⊣ Xa: rivaroxaban,\napixaban\n⊣ IIa: dabigatran', C.violet, { size: 9.5, lh: 12 }) +
            box(304, 160, 112, 74, '와파린\nII·VII·IX·X\n(+단백 C·S)\n합성 억제 → PT', C.magenta, { size: 10, lh: 13 }) +
            T(360, 256, 'VII 반감기 가장 짧음\n→ PT가 먼저 늘어남', { size: 10, fill: C.sub, top: true, lh: 13 }),
            '응고 연쇄반응과 약물 작용 위치')
    };

    // ===== 16. 출혈 검사 패턴 =====
    F.bleeding_pattern = {
        title: 'PT·aPTT 2×2 패턴표 — 결과 조합으로 질환 좁히기',
        caption: '혈소판 수가 정상이면 이 표로, 혈소판까지 떨어져 있으면 DIC·중증 간질환을 먼저 생각한다. 혼합검사(정상 혈장 1:1)로 "결핍(교정됨)" vs "억제인자(교정 안 됨)"를 가른다.',
        kind: 'table',
        html: table(['', 'aPTT 정상', 'aPTT 연장'], [
            ['PT 정상', '혈소판 문제(ITP, 기능 이상)<br>vWD 경증 · XIII 결핍<br>혈관 문제(괴혈병 등)', '<b>혈우병 A(VIII)·B(IX)·C(XI)</b><br>vWD(VIII 동반↓) · 헤파린<br>루푸스항응고인자(출혈 X, 혈전!)<br>XII·HMWK·PK 결핍(출혈 X)'],
            ['PT 연장', '<b>VII 결핍</b><br>와파린 초기 · 비타민 K 결핍 초기<br>간질환 초기', '공통경로(X·V·II·섬유소원) 결핍<br>와파린 과량 · 비타민 K 결핍 진행<br>간질환 진행 · <b>DIC(혈소판↓ 동반)</b>']
        ])
    };

    // ===== 17. 혼합검사 =====
    (function () {
        const xs = ['환자 혈장', '1:1 혼합 직후', '37℃ 2시간 후'];
        const f = frame({ x0: 50, y0: 30, w: 290, h: 160, xmin: 0, xmax: 2, ymin: 20, ymax: 100,
            xticks: xs.map((l, i) => ({ v: i, l })), yticks: [20, 35, 60, { v: 100, l: '100초' }], ylabel: 'aPTT (초)' });
        const fmt = (p) => `${xs[p[0]]} · aPTT ${p[1]}초`;
        F.mixing = {
            title: '혼합검사 — 정상 혈장을 섞으면 교정되는가?',
            caption: '인자 "결핍"은 정상 혈장이 모자란 인자를 채워 바로 교정된다. "억제인자(항체)"는 섞은 혈장의 인자까지 공격해 교정되지 않는다 — VIII 억제인자는 시간·온도 의존이라 2시간 배양 후 다시 늘어나고, 루푸스항응고인자는 처음부터 교정되지 않는다. 혈우병 환자가 인자를 맞아도 출혈이 심해지고 혼합검사에서 교정 안 되면 억제인자 → 우회제제(rFVIIa, aPCC).',
            kind: 'chart', schematic: true,
            html: svg(420, 258,
                '<g transform="translate(0,18)">' + f.body +
                `<rect x="50" y="${f.sy(35)}" width="290" height="${f.sy(20) - f.sy(35)}" fill="${C.aqua}" fill-opacity="0.1"/>` +
                T(338, f.sy(27.5), '정상 범위', { size: 10, anchor: 'end', fill: C.sub }) +
                series(f, [[0, 82], [1, 34], [2, 35]], C.blue, '인자 결핍', { fmt, straight: true, r: 4 }) +
                series(f, [[0, 80], [1, 48], [2, 74]], C.orange, 'VIII 억제인자', { fmt, straight: true, r: 4 }) +
                series(f, [[0, 72], [1, 68], [2, 69]], C.violet, '루푸스항응고인자', { fmt, straight: true, r: 4 }) +
                T(f.sx(2) + 8, f.sy(35), '결핍 → 교정', { size: 10.5, anchor: 'start', weight: 'bold' }) +
                T(f.sx(2) + 8, f.sy(76), '억제인자', { size: 10.5, anchor: 'start', weight: 'bold' }) +
                T(f.sx(2) + 8, f.sy(64), 'LA', { size: 10.5, anchor: 'start', weight: 'bold' }) +
                '</g>' + legend(54, 8, [{ name: '인자 결핍', color: C.blue }, { name: 'VIII 억제인자', color: C.orange }, { name: '루푸스항응고인자', color: C.violet }], { size: 10 }),
                '혼합검사 결과 해석')
        };
    })();

    // ===== 18. 1차·2차 지혈 =====
    F.hemostasis = {
        title: '1차 지혈(혈소판 마개)과 2차 지혈(섬유소) — 어디가 고장나면 어떤 출혈?',
        caption: '1차 지혈 장애(혈소판·vWF): 점상출혈·자반, 잇몸·코피·월경과다 같은 점막출혈, 다치자마자 출혈. 2차 지혈 장애(응고인자): 관절·근육 같은 깊은 출혈, 지연 출혈(혈우병). 혈소판 무력증(Glanzmann)은 GPIIb/IIIa, Bernard-Soulier는 GPIb 결핍(거대혈소판).',
        kind: 'diagram',
        html: svg(420, 310,
            `<rect x="6" y="40" width="408" height="22" rx="4" fill="${C.red}" fill-opacity="0.12"/>` +
            T(210, 51, '손상된 혈관벽 — 콜라겐 노출', { size: 10.5, fill: C.sub }) +
            T(210, 16, '1차 지혈: 혈소판 마개', { size: 12, weight: 'bold' }) +
            box(12, 74, 126, 58, '① 부착\nvWF가 콜라겐과\n혈소판 GPIb를 연결', C.blue, { size: 10, lh: 13 }) +
            arrow(138, 103, 148, 103) +
            box(148, 74, 126, 58, '② 활성·분비\nADP · TXA₂ 방출\n→ 주변 혈소판 호출', C.blue, { size: 10, lh: 13 }) +
            arrow(274, 103, 284, 103) +
            box(284, 74, 128, 58, '③ 응집\nGPIIb/IIIa가\n섬유소원으로 연결', C.blue, { size: 10, lh: 13 }) +
            T(75, 148, 'vWD · Bernard-Soulier', { size: 10, fill: C.ink }) +
            T(211, 148, 'aspirin(COX→TXA₂)\nclopidogrel(P2Y12)', { size: 10, fill: C.ink, top: true, lh: 13 }) +
            T(348, 148, 'Glanzmann\nabciximab', { size: 10, fill: C.ink, top: true, lh: 13 }) +
            arrow(210, 178, 210, 196) +
            T(210, 206, '2차 지혈: 응고인자 → 섬유소 그물이 마개를 단단히', { size: 12, weight: 'bold' }) +
            box(12, 222, 196, 80, '1차 장애 (혈소판·vWF)\n점상출혈·자반 · 점막출혈\n(코피·잇몸·월경과다)\n다치자마자 출혈', C.orange, { size: 10.5, lh: 14 }) +
            box(214, 222, 198, 80, '2차 장애 (응고인자)\n관절혈증·근육 내 혈종\n깊은 출혈 · 지연 출혈\n(혈우병)', C.violet, { size: 10.5, lh: 14 }),
            '1차 지혈과 2차 지혈')
    };

    // ===== 19. CML 분자반응 =====
    (function () {
        const f = frame({ x0: 52, y0: 20, w: 236, h: 200, xmin: 0, xmax: 36, ymin: 0.001, ymax: 100, log: true,
            xticks: [0, 3, 6, 12, 18, 24, { v: 36, l: '36개월' }],
            yticks: [{ v: 100, l: '100%' }, { v: 10, l: '10' }, { v: 1, l: '1' }, { v: 0.1, l: '0.1' }, { v: 0.01, l: '0.01' }, { v: 0.001, l: '0.001' }],
            ylabel: 'BCR::ABL1 (IS %)', xlabel: 'TKI 시작 후 개월' });
        const fmt = (p) => `${p[0]}개월 · BCR::ABL1 ${p[1]}%`;
        const ref = (v, lab, sub) => `<line x1="52" x2="288" y1="${f.sy(v).toFixed(1)}" y2="${f.sy(v).toFixed(1)}" stroke="${C.violet}" stroke-opacity="0.35" stroke-width="1"/>` +
            T(296, f.sy(v), lab, { size: 10.5, anchor: 'start', weight: 'bold' }) + (sub ? T(296, f.sy(v) + 12, sub, { size: 9.5, anchor: 'start', fill: C.sub }) : '');
        F.cml_response = {
            title: 'CML 치료 반응 — BCR::ABL1을 몇 log 줄였나 (MR 단계)',
            caption: 'MR 숫자 = 기준값(100%)에서 줄어든 log 수: MR1 10%, MR2 1%, MR3 0.1%(=MMR), MR4 0.01%, MR4.5 0.0032%. 교수님 강조: 3개월에 10% 이하(조기분자반응)면 MMR 도달 가능성이 높고, MR2(≈CCyR, Ph 0%)만 달성하면 정상인에 가까운 생존. MMR은 재발·진행을 줄이지만 생존을 더 늘리지는 않는다. DMR(MR4 이상)을 2~5년 유지하면 약을 끊어 보는 TFR을 고려.',
            kind: 'chart', schematic: true,
            html: svg(420, 262,
                f.body +
                ref(10, 'MR1 10%', '3개월 목표(EMR)') + ref(1, 'MR2 1% ≈ CCyR', '생존 보장') +
                ref(0.1, 'MR3 0.1% = MMR', '재발·진행↓') + ref(0.01, 'MR4 0.01%', 'DMR → TFR 고려') +
                ref(0.0032, '', '') +
                series(f, [[0, 100], [1, 45], [3, 7], [6, 0.9], [12, 0.07], [18, 0.02], [24, 0.008], [36, 0.002]], C.blue, '예시 환자', { fmt }) +
                `<g><title>3개월 목표: BCR::ABL1 ≤10%</title><circle cx="${f.sx(3)}" cy="${f.sy(10)}" r="6" fill="none" stroke="${C.orange}" stroke-width="2"/></g>` +
                `<g><title>12개월: MR2(≤1%) 이상</title><circle cx="${f.sx(12)}" cy="${f.sy(1)}" r="6" fill="none" stroke="${C.orange}" stroke-width="2"/></g>` +
                T(f.sx(3) + 10, f.sy(10) - 10, '3개월 ≤10%', { size: 10, anchor: 'start', fill: C.ink }) +
                T(f.sx(12) + 10, f.sy(1) - 10, '12개월 ≤1%', { size: 10, anchor: 'start', fill: C.ink }),
                'CML BCR::ABL1 분자반응 로그 그래프')
        };
    })();

    // ===== 20. CML 자연경과 =====
    F.cml_course = {
        title: 'CML의 자연경과 — TKI 이전엔 3단계로 진행',
        caption: 'TKI 이전: 만성기(4~6년) → 가속기(12~18개월) → 급성기(3~12개월, AML형 60%·ALL형 25%). 가속기 신호: TKI에 반응 없는 백혈구·혈소판 증가 또는 혈소판 <10만, 말초 호염기구 ≥20%, 모세포 10~19%, 추가 염색체 이상(이중 Ph, +8, i(17q), del(17p), 3q26). 지금은 TKI 덕분에 대부분 만성기에 머물며 10년 생존 85%.',
        kind: 'diagram',
        html: svg(420, 230,
            box(6, 30, 200, 52, '만성기 (CP)\n4~6년 · 모세포 <10%', C.blue) + arrow(206, 56, 216, 56) +
            box(216, 30, 100, 52, '가속기 (AP)\n12~18개월', C.yellow) + arrow(316, 56, 326, 56) +
            box(326, 30, 88, 52, '급성기 (BC)\n3~12개월', C.red) +
            T(210, 14, 'TKI 이전 시대 (연 사망률 처음 2년 10% → 이후 15~20%)', { size: 10.5, fill: C.sub }) +
            T(370, 96, 'AML형 60%\nALL형 25%', { size: 10, top: true, lh: 13 }) +
            T(266, 96, '호염기구 ≥20%\n모세포 10~19%\n추가 염색체 이상', { size: 10, top: true, lh: 13 }) +
            box(6, 158, 408, 62, 'TKI 시대: 만성기 10년 생존 85% (CML 관련 사망만 보면 93%)\n대부분 만성기에 머무름 → 이식은 2세대 TKI 저항·T315I·가속기/급성기 진행 때만\n처음부터 가속기(de novo AP)여도 TKI로 8년 생존 75%', C.aqua, { size: 10.5, lh: 15, boldFirst: true }),
            'CML 자연경과')
    };

    // ===== 21. BCR::ABL1과 TKI 결합 부위 =====
    F.bcr_abl_tki = {
        title: 'BCR::ABL1 키나아제와 TKI — ATP 주머니 vs myristoyl 주머니',
        caption: '정상 ABL1은 N말단 myristoyl기가 자기 몸의 myristoyl pocket에 끼어 스스로 꺼진다. BCR과 융합하면 이 N말단이 떨어져 나가 키나아제가 항상 켜진다(ATP 없이도 자가인산화 → RAS-MAPK, STAT, PI3K-AKT). 1·2세대 TKI와 ponatinib은 ATP 자리, asciminib은 myristoyl 자리(STAMP)에 붙는다. T315I(gatekeeper, threonine→isoleucine)는 ponatinib·asciminib만 듣는다.',
        kind: 'diagram',
        html: svg(420, 290,
            `<ellipse cx="160" cy="130" rx="140" ry="92" fill="${C.blue}" fill-opacity="0.08" stroke="${C.blue}" stroke-width="1.4"/>` +
            T(160, 58, 'ABL1 키나아제 도메인', { size: 11.5, weight: 'bold' }) +
            `<path d="M70,120 q30,-30 60,0 q-30,30 -60,0 Z" fill="${C.orange}" fill-opacity="0.25" stroke="${C.orange}" stroke-width="1.4"/>` +
            T(100, 120, 'ATP 자리', { size: 10.5, weight: 'bold' }) +
            `<circle cx="134" cy="138" r="9" fill="${C.red}"/>` + T(134, 138, 'T', { size: 10, fill: '#fff', weight: 'bold' }) +
            T(134, 160, 'T315I', { size: 10, weight: 'bold' }) +
            `<path d="M190,170 q30,-28 60,0 q-30,28 -60,0 Z" fill="${C.violet}" fill-opacity="0.25" stroke="${C.violet}" stroke-width="1.4"/>` +
            T(220, 170, 'myristoyl\npocket', { size: 10, weight: 'bold', lh: 12 }) +
            box(10, 238, 128, 46, '1세대 imatinib\n2세대 dasatinib·\nnilotinib·bosutinib', C.orange, { size: 9.5, lh: 12 }) +
            arrow(74, 238, 92, 136, { color: C.orange }) +
            box(146, 238, 118, 46, '3세대 ponatinib\nT315I에도 효과', C.red, { size: 10, lh: 13 }) +
            arrow(205, 238, 140, 150, { color: C.red }) +
            box(272, 238, 142, 46, 'asciminib (STAMP)\nmyristoyl 자리 · T315I OK\n곧 1차로 올라올 약', C.violet, { size: 9.5, lh: 12 }) +
            arrow(330, 238, 240, 178, { color: C.violet }) +
            box(316, 40, 100, 76, 'BCR 융합\nN말단 소실\n→ 자가억제 X\n→ 항상 ON', C.gray, { size: 10, lh: 13, alpha: '22' }) +
            T(366, 132, 't(9;22) Ph\np210(e13a2/e14a2)', { size: 9.5, fill: C.sub, top: true, lh: 12 }),
            'BCR-ABL1 키나아제와 TKI 결합 부위')
    };

    // ===== 22. MDS IPSS-R 생존 (23 필기 표) =====
    (function () {
        const g = ['매우 낮음', '낮음', '중간', '높음', '매우 높음'];
        const ms = [8.8, 5.3, 3.0, 1.6, 0.8];
        const aml = [null, 10.8, 3.2, 1.4, 0.7];
        const ramp = ['#84b9f3', '#519ced', '#257de0', '#1b64be', '#0f4a96'];
        const x0 = 76, w = 250, max = 11;
        const sx = (v) => x0 + (v / max) * w;
        const rowH = 26;
        function bars(y0, vals, unitLabel, nr) {
            let b = '';
            vals.forEach((v, i) => {
                const y = y0 + i * rowH;
                b += T(x0 - 8, y + 9, g[i], { size: 10.5, anchor: 'end' });
                if (v == null) {
                    b += T(x0 + 4, y + 9, nr, { size: 10.5, anchor: 'start', fill: C.sub });
                } else {
                    const bw = Math.max(4, sx(v) - x0);
                    b += `<g><title>${g[i]} — ${unitLabel} ${v}년</title><path d="M${x0},${y} h${bw - 4} a4,4 0 0 1 4,4 v10 a4,4 0 0 1 -4,4 h-${bw - 4} Z" fill="${ramp[i]}"/></g>`;
                    b += T(sx(v) + 6, y + 9, v + '년', { size: 10.5, anchor: 'start', weight: 'bold' });
                }
            });
            b += `<line x1="${x0}" x2="${x0}" y1="${y0 - 4}" y2="${y0 + vals.length * rowH - 4}" stroke="${C.axis}"/>`;
            return b;
        }
        F.mds_survival = {
            title: 'IPSS-R 위험군별 중앙 생존기간과 AML 진행 (23 필기 표)',
            caption: '세포유전학(5군)·골수 모세포·Hb·혈소판·ANC 점수를 더해 5개 위험군으로 나눈다(IPSS-R 2012, 지금 임상에서 가장 많이 씀). 위험군이 올라갈수록 생존이 급격히 짧아진다 — 매우 높음은 1년도 못 산다. 그래도 사망의 대부분(67~87%)은 백혈병 전환이 아니라 혈구감소 합병증(감염·출혈) 때문.',
            kind: 'chart',
            html: svg(420, 330,
                T(10, 12, '중앙 생존기간 (년)', { size: 11.5, weight: 'bold', anchor: 'start' }) +
                bars(26, ms, '중앙 생존', '') +
                T(10, 172, '25%가 AML로 진행하기까지 (년)', { size: 11.5, weight: 'bold', anchor: 'start' }) +
                bars(186, aml, '25% AML 진행', '도달 안 함') +
                T(210, 322, '출처: Greenberg et al. Blood 2012 (IPSS-R) — 이승신pf 23 필기 표', { size: 9.5, fill: C.sub }),
                'IPSS-R 위험군별 생존 막대그래프')
        };
    })();

    // ===== 23. MDS 치료 흐름 =====
    F.mds_tx = {
        title: 'MDS 치료 — 저위험 vs 고위험, 딱 두 갈래',
        caption: '23 필기: "치료하는 입장에선 저위험과 고위험 딱 두 개로만 분류". 저위험은 삶의 질·빈혈 교정이 목표(이식·HMA를 일괄로 주지 않음). 고위험은 생존 1~2년 이내 → 완치는 이식이 유일, 70세 미만·기저질환 심하지 않으면 이식, 못 하면 HMA.',
        kind: 'diagram',
        html: svg(420, 330,
            box(110, 6, 200, 46, 'MDS 진단 (골수검사)\n염색체 + NGS 유전자검사 필수', C.violet, { size: 10.5 }) +
            arrow(210, 52, 210, 66) + box(130, 66, 160, 28, 'IPSS-R / IPSS-M', C.gray, { alpha: '24', size: 11 }) +
            elbow(170, 94, 105, 118, { my: 106 }) + elbow(250, 94, 315, 118, { my: 106 }) +
            box(6, 118, 198, 40, '저위험\n목표: 빈혈 교정 · 삶의 질', C.blue, { size: 10.5 }) +
            box(216, 118, 198, 40, '고위험\n목표: 생존 연장 · 완치', C.red, { size: 10.5 }) +
            T(12, 172, '• 수혈 + 철 킬레이트(ferritin >1,000)\n• ESA(darbepoetin) — EPO 낮은 빈혈\n• del(5q) → lenalidomide\n• SF3B1·환상철적모구 → luspatercept\n• 저세포성·젊음(<60)·HLA-DR15\n   → ATG + cyclosporine\n• 혈소판↓ → TPO 작용제(일상 X)\n• 반복 감염 → G-CSF', { size: 10.5, anchor: 'start', top: true, lh: 16 }) +
            T(222, 172, '• 동종 조혈모세포이식 = 유일한 완치\n  (70세 미만, 기저질환 심하지 않을 때)\n• 이식 불가 → HMA\n  azacitidine · decitabine\n  (탈메틸화 → 분화 회복,\n   AML 진행 늦춤, 부작용 골수억제)\n• 임상시험', { size: 10.5, anchor: 'start', top: true, lh: 16 }) +
            T(210, 318, '⚠ 저위험에게 이식은 하지 않는다', { size: 11, weight: 'bold' }),
            'MDS 위험도별 치료 흐름도')
    };

    // ===== 24. CHIP·ICUS·CCUS =====
    F.mds_precursor = {
        title: 'MDS 전단계 — CHIP · ICUS · CCUS 한눈에',
        caption: '이름 그대로 읽으면 된다: C(clonal) = 클론 변이 있음, I(idiopathic) = 없음, CU(cytopenia of undetermined significance) = 혈구감소 있음. 23 필기: CCUS는 "새로운 개념이고 중요" — 원인 불명이지만 MDS로 진행할 위험이 다른 것보다 10배 이상.',
        kind: 'table',
        html: table(['', '클론 변이', '혈구감소', '이형성(≥10%)', '의미'], [
            ['CHIP', OK, NO, NO, '나이 들수록 증가 · 혈액암 + <b>심혈관질환</b> 위험(DNMT3A, TET2, ASXL1)'],
            ['ICUS', NO, OK, NO, '원인 불명 혈구감소'],
            ['CCUS', OK, OK, NO, '<b>MDS 진행 위험 10배 이상</b>'],
            ['MDS', OK, OK, OK, '골수부전 + AML 진행 위험']
        ])
    };

    // ===== 25. 범혈구감소 접근 =====
    F.cytopenia_approach = {
        title: '범혈구감소 접근 — 골수 안의 문제인가, 밖의 문제인가',
        caption: '말초에서 세 계열이 다 줄었을 때 골수검사의 세포충실도가 갈림길. 골수가 비었으면(저세포성) 재생불량빈혈·저세포성 MDS·PNH(동반), 골수가 찼는데 말초가 줄었으면 비효율 조혈(MDS, B12 결핍)·골수 침윤(백혈병, 골수로)·비장에서 소모(비장기능항진).',
        kind: 'diagram',
        html: svg(420, 300,
            box(120, 6, 180, 34, '범혈구감소', C.violet, { size: 12.5 }) +
            arrow(210, 40, 210, 56) + box(110, 56, 200, 32, '골수검사: 세포충실도', C.gray, { alpha: '24', size: 11 }) +
            elbow(160, 88, 100, 112, { my: 100 }) + elbow(260, 88, 320, 112, { my: 100 }) +
            box(6, 112, 190, 40, '저세포성 골수\n(조혈세포가 비어 있음)', C.blue, { size: 10.5 }) +
            box(224, 112, 190, 40, '정상~과세포성 골수\n(세포는 있는데 말초는 감소)', C.orange, { size: 10.5 }) +
            T(14, 166, '• 재생불량빈혈(AA)\n   세포충실도 <25%, 지방 골수\n• 저세포성 MDS (~20%)\n• PNH 동반 (AA의 일부)\n• 판코니빈혈(소아, 염색체 파손↑)\n• 약물·방사선·바이러스', { size: 10.5, anchor: 'start', top: true, lh: 16 }) +
            T(232, 166, '• MDS — 이형성, 대구성\n• 급성백혈병 — 모세포 ≥20%\n• B12·엽산 결핍 — 거대적모구\n• 골수로(섬유화·암 전이)\n   → 백적모구증·눈물방울적혈구\n• 비장기능항진 — 비장 큼\n• PNH', { size: 10.5, anchor: 'start', top: true, lh: 16 }) +
            T(210, 290, '말초에 모세포·대구성·이형성이 있으면 AA보다 MDS·백혈병 쪽', { size: 10.5, fill: C.sub }),
            '범혈구감소 감별 흐름도')
    };

    // ===== 26. AA 중증도 =====
    F.aa_severity = {
        title: '재생불량빈혈 중증도 — 치료가 달라지므로 꼭 구분',
        caption: '골수 세포충실도 <25%에 더해 아래 세 가지 중 2개 이상이면 중증(SAA), 그중 ANC <200이면 최중증(vSAA). 젊고 HLA 일치 형제가 있으면 동종이식, 아니면 ATG + cyclosporine(± eltrombopag).',
        kind: 'table',
        html: table(['', '비중증(non-SAA)', '중증 SAA', '최중증 vSAA'], [
            ['골수 세포충실도', '감소', '&lt;25% (또는 25~50%에 조혈세포 &lt;30%)', 'SAA와 같음'],
            ['ANC', '기준 미달', '&lt;500/μL', '<b>&lt;200/μL</b>'],
            ['혈소판', '', '&lt;20,000/μL', '&lt;20,000/μL'],
            ['망상적혈구', '', '&lt;20,000/μL (보정 &lt;1%)', '&lt;20,000/μL'],
            ['판정', 'SAA 기준 미충족', '세 가지 중 2개 이상', 'SAA + ANC &lt;200']
        ])
    };

    // ===== 27. MPN 드라이버 변이 =====
    (function () {
        const rows = [
            { n: 'PV', v: [97, 0, 0, 3] },
            { n: 'ET', v: [55, 25, 5, 15] },
            { n: 'PMF', v: [60, 25, 7, 8] }
        ];
        const keys = ['JAK2', 'CALR', 'MPL', '삼중음성'];
        const cols = [C.blue, C.orange, C.aqua, '#c3c9d1'];
        const x0 = 50, w = 340, sx = (v) => (v / 100) * w;
        let body = legend(50, 12, keys.map((k, i) => ({ name: k, color: cols[i] })));
        rows.forEach((r, ri) => {
            const y = 34 + ri * 44;
            body += T(x0 - 8, y + 10, r.n, { size: 12, weight: 'bold', anchor: 'end' });
            let cx = x0;
            r.v.forEach((v, i) => {
                if (!v) return;
                const ww = sx(v) - 2;
                body += `<g><title>${r.n} — ${keys[i]} 약 ${v}%</title><rect x="${cx.toFixed(1)}" y="${y}" width="${Math.max(ww, 1).toFixed(1)}" height="20" rx="3" fill="${cols[i]}"/></g>`;
                if (ww > 34) body += T(cx + ww / 2, y + 10, v + '%', { size: 10.5, fill: i === 3 ? C.ink : '#fff', weight: 'bold' });
                cx += sx(v);
            });
        });
        F.mpn_drivers = {
            title: 'MPN 드라이버 변이 — 질환별 대략적 빈도',
            caption: 'PV는 거의 전부 JAK2(V617F ~95% + exon 12 ~3% — exon 12는 PV에서만, 적혈구만 증가). ET·PMF는 JAK2 50~60%, CALR 25% 안팎, MPL 소수, 삼중음성 10% 안팎. JAK2 V617F가 있는 ET는 혈전 위험이 더 크고, CALR 변이 PMF(특히 type 1 결손)는 상대적으로 예후가 좋다. 수치는 교과서 기준 대략값.',
            kind: 'chart',
            html: svg(420, 176, body +
                T(220, 168, '모두 JAK-STAT 신호를 상시 활성화 → ruxolitinib(JAK 억제제)', { size: 10.5, fill: C.sub }),
                'MPN 질환별 드라이버 변이 비율')
        };
    })();

    // ===== 28. 백혈병 PBS 패턴 =====
    (function () {
        const st = ['모세포', '전골수구', '골수구', '후골수구', '띠', '분엽'];
        const panels = [
            { n: '급성백혈병', v: [70, 2, 1, 1, 3, 23], note: '모세포 + 성숙 호중구\n중간 단계가 빔(hiatus)\n혈소판↓' },
            { n: 'CML', v: [2, 5, 20, 12, 18, 43], note: '모든 단계가 연속\n+ 호염기·호산구↑\n혈소판↑' },
            { n: '반응성 좌방이동', v: [0, 0, 2, 5, 25, 68], note: '감염: 띠·후골수구까지\n모세포 없음\n대개 WBC <5만' }
        ];
        let body = '';
        panels.forEach((p, pi) => {
            const ox = 8 + pi * 138, bw = 16, base = 132, hmax = 86;
            body += T(ox + 62, 12, p.n, { size: 11.5, weight: 'bold' });
            body += `<line x1="${ox}" x2="${ox + 126}" y1="${base}" y2="${base}" stroke="${C.axis}"/>`;
            p.v.forEach((v, i) => {
                const h = Math.max(v / 70 * hmax, v ? 2 : 0);
                const x = ox + 4 + i * 20.5;
                if (h) body += `<g><title>${p.n} — ${st[i]} ${v}% (모식도)</title><path d="M${x},${base} v-${Math.max(h - 3, 0).toFixed(1)} a3,3 0 0 1 3,-3 h${bw - 6} a3,3 0 0 1 3,3 v${Math.max(h - 3, 0).toFixed(1)} Z" fill="${C.blue}"/></g>`;
                body += `<text transform="translate(${x + bw / 2},${base + 6}) rotate(55)" font-size="9" fill="${C.sub}">${st[i]}</text>`;
            });
            body += T(ox + 63, 198, p.note, { size: 9.5, top: true, lh: 13 });
        });
        F.leukemia_pbs = {
            title: '말초혈액 백혈구 분화 단계 분포 — 급성 vs CML vs 반응성',
            caption: '같은 "백혈구 증가"라도 어떤 단계가 나오느냐가 다르다. 급성백혈병은 모세포와 성숙 세포 사이가 비고(백혈병 틈새), CML은 모든 단계가 다 나오며 혈소판이 오히려 높다. CLL은 이와 달리 크기 일정한 작은 성숙 림프구 + smudge cell만 깔린다. (막대 높이는 개념 설명용)',
            kind: 'chart', schematic: true,
            html: svg(420, 244, body, '백혈병 유형별 말초혈액 백혈구 분화 단계 분포')
        };
    })();

    // ===== 29. 조혈모세포이식 시간축 =====
    F.hsct_timeline = {
        title: '동종 조혈모세포이식 후 시간표 — 언제 무엇을 조심하나',
        caption: '생착(호중구 회복)은 말초혈액(PBSC) 약 2주, 골수 2~3주, 제대혈은 더 늦다. 첫 한 달은 호중구감소 감염·점막염·간 정맥폐쇄병(VOD/SOS: busulfan, 체중↑·복수·압통성 간비대·황달). 100일 이내 급성 GVHD(피부·간·위장관), CMV 재활성(선제 치료). 100일 이후 만성 GVHD(건조증후군·피부경화·폐쇄세기관지염). PJP 예방 TMP-SMX 6개월.',
        kind: 'diagram',
        html: (function () {
            const x0 = 64, w = 340, sx = (d) => x0 + (d + 10) / 210 * w;
            const lane = (y, d1, d2, label, color) => `<g><title>${label}: ${d1}~${d2}일</title><rect x="${sx(d1).toFixed(1)}" y="${y}" width="${(sx(d2) - sx(d1)).toFixed(1)}" height="16" rx="4" fill="${color}" fill-opacity="0.85"/></g>`;
            let b = '';
            [-10, 0, 30, 100, 200].forEach(d => {
                b += `<line x1="${sx(d)}" x2="${sx(d)}" y1="24" y2="214" stroke="${C.grid}"/>` + (d === -10 ? T(sx(d) - 2, 226, '전처치', { size: 10, fill: C.sub, anchor: 'end' }) : T(sx(d), 226, d === 0 ? 'Day 0' : d + '일', { size: 10, fill: C.sub }));
            });
            const rows = [
                ['생착', 0, 21, C.aqua, 'PBSC ~14일 · BM 14~21일'],
                ['세균·진균 감염', 0, 30, C.orange, '호중구감소기'],
                ['VOD / SOS', 0, 30, C.yellow, 'busulfan · 간비대·복수·황달'],
                ['급성 GVHD', 14, 100, C.red, '피부 · 간 · 위장관'],
                ['CMV 재활성', 30, 100, C.violet, 'ganciclovir 선제 치료'],
                ['만성 GVHD', 100, 200, C.magenta, '건조증 · 피부경화 · 폐'],
                ['PJP 예방', 0, 180, C.blue, 'TMP-SMX 6개월']
            ];
            rows.forEach((r, i) => {
                const y = 28 + i * 26;
                b += T(x0 - 6, y + 8, r[0], { size: 10, anchor: 'end', weight: 'bold' });
                b += lane(y, r[1], r[2], r[0], r[3]);
                b += sx(r[2]) + 4 + r[4].length * 7 > 416
                    ? T(sx(r[1]) + 6, y + 8, r[4], { size: 9.5, anchor: 'start', fill: r[3] === C.blue ? '#fff' : C.ink, weight: 'bold' })
                    : T(sx(r[2]) + 4, y + 8, r[4], { size: 9.5, anchor: 'start', fill: C.sub });
            });
            b += T(sx(-5), 14, '', {});
            return svg(420, 236, b, '조혈모세포이식 후 합병증 시간표');
        })()
    };

    // ===== 30. B세포 분화와 림프종 기원 =====
    F.bcell_origin = {
        title: 'B세포 분화 단계와 림프종의 기원 — 어느 단계 세포가 암이 됐나',
        caption: '림프종은 B세포가 "어느 단계에서 멈췄는가"로 이름이 정해진다. 미성숙(TdT+)이면 림프모구, 배중심(CD10·BCL6)이면 소포·버킷·GCB형 DLBCL·호지킨, 배중심 이후면 변연부(MALT)·ABC형 DLBCL, 끝까지 가면 형질세포종양. CD5 양성 B세포 종양은 CLL과 외투세포림프종(cyclin D1, t(11;14)) 두 개만 기억.',
        kind: 'diagram',
        html: svg(420, 300,
            box(4, 20, 74, 50, '전구 B\n(골수)', C.violet, { size: 10.5 }) + arrow(78, 45, 88, 45) +
            box(88, 20, 74, 50, '미접촉 B\n(naive)', C.blue, { size: 10.5 }) + arrow(162, 45, 172, 45) +
            box(172, 20, 80, 50, '배중심 B\n(CD10·BCL6)', C.orange, { size: 10.5 }) + arrow(252, 45, 262, 45) +
            box(262, 20, 74, 50, '기억 B\n변연부 B', C.aqua, { size: 10.5 }) + arrow(336, 45, 346, 45) +
            box(346, 20, 70, 50, '형질세포\n(CD138)', C.magenta, { size: 10.5 }) +
            T(41, 92, 'B-ALL / LBL\nTdT+, CD19+\n(소아 최다)', { size: 10, top: true, lh: 14 }) +
            T(125, 92, '외투세포(MCL)\nCD5+ cyclin D1\nt(11;14)\nCLL/SLL\nCD5+ CD23+', { size: 10, top: true, lh: 14 }) +
            T(212, 92, '소포(FL) t(14;18) BCL2\n버킷 t(8;14) MYC\nDLBCL-GCB형\n호지킨(RS세포)', { size: 10, top: true, lh: 14 }) +
            T(299, 92, '변연부·MALT\n(H. pylori 등)\nDLBCL-ABC형\n(예후 더 나쁨)', { size: 10, top: true, lh: 14 }) +
            T(381, 92, '다발골수종\nWaldenström\n(IgM)', { size: 10, top: true, lh: 14 }) +
            box(10, 196, 400, 96, '국내 비호지킨림프종 빈도: DLBCL 1위(~31%) > MALT 2위 > 소포림프종\nT세포: 혈관면역모구 T(배중심 도움T, CD10·BCL6·PD1·CXCL13)\n역형성큰세포(ALK, CD30) · NK/T 비강형(EBV) · 균상식육종(Pautrier)\n진단은 FNA가 아니라 절제생검 — 림프절 구조를 봐야 한다', C.gray, { size: 10.5, lh: 16, alpha: '18', boldFirst: false }),
            'B세포 분화 단계와 림프종 기원')
    };

    // ===== 31. Ann Arbor 병기 =====
    F.ann_arbor = {
        title: 'Ann Arbor 병기 — 가로막(횡격막)이 기준선',
        caption: 'I기: 림프절 한 부위. II기: 가로막 같은 쪽 두 부위 이상. III기: 가로막 위·아래 양쪽. IV기: 림프절 밖 장기(골수·간·폐 등)의 미만성 침범 — 골수 침범이면 바로 IV기. B 증상(발열 >38℃, 야간 발한, 6개월 내 체중 10% 이상 감소)이 있으면 "B"를 붙이고 예후가 나쁘다.',
        kind: 'diagram',
        html: (function () {
            let b = '';
            const st = [
                { n: 'I', dots: [[50, 44]], note: '한 부위' },
                { n: 'II', dots: [[38, 44], [64, 62]], note: '같은 쪽 2곳↑' },
                { n: 'III', dots: [[50, 44], [44, 118], [58, 118]], note: '위·아래 모두' },
                { n: 'IV', dots: [[50, 44]], organ: true, note: '림프절 밖 장기\n(골수·간·폐)' }
            ];
            st.forEach((s, i) => {
                const ox = 6 + i * 104;
                b += `<rect x="${ox + 18}" y="20" width="64" height="130" rx="22" fill="${C.soft}" stroke="${C.axis}"/>`;
                b += `<circle cx="${ox + 50}" cy="10" r="0" />`;
                b += `<line x1="${ox + 12}" x2="${ox + 88}" y1="86" y2="86" stroke="${C.violet}" stroke-width="2"/>`;
                s.dots.forEach(d => { b += `<circle cx="${ox + d[0]}" cy="${d[1]}" r="7" fill="${C.orange}" stroke="#fff" stroke-width="2"/>`; });
                if (s.organ) b += `<ellipse cx="${ox + 62}" cy="104" rx="15" ry="10" fill="${C.red}" fill-opacity="0.75"/><ellipse cx="${ox + 38}" cy="122" rx="9" ry="7" fill="${C.red}" fill-opacity="0.75"/>`;
                b += T(ox + 50, 168, s.n + '기', { size: 13, weight: 'bold' });
                b += T(ox + 50, 188, s.note, { size: 10.5, top: true, lh: 13 });
            });
            b += T(400, 80, '가로막', { size: 9.5, anchor: 'end', fill: C.violet });
            b += box(10, 222, 400, 52, '치료(DLBCL): I~II기·bulky 아님 → R-CHOP 3회 + 방사선 / III~IV기 → R-CHOP 6회\nIPI: 나이 >60 · LDH↑ · 수행능력 ≥2 · III/IV기 · 림프절외 >1곳', C.blue, { size: 10.5, lh: 16, boldFirst: false });
            return svg(420, 282, b, 'Ann Arbor 병기 모식도');
        })()
    };

    // ===== 32. 혈청단백 전기영동 M단백 =====
    (function () {
        function curve(ox, mspike) {
            const pts = [];
            for (let i = 0; i <= 100; i++) {
                const x = i / 100;
                let y = 0.95 * Math.exp(-Math.pow((x - 0.14) / 0.035, 2))
                    + 0.12 * Math.exp(-Math.pow((x - 0.32) / 0.03, 2))
                    + 0.22 * Math.exp(-Math.pow((x - 0.46) / 0.04, 2))
                    + 0.2 * Math.exp(-Math.pow((x - 0.6) / 0.045, 2))
                    + 0.28 * Math.exp(-Math.pow((x - 0.82) / 0.09, 2)) * (mspike ? 0.45 : 1);
                if (mspike) y += 0.75 * Math.exp(-Math.pow((x - 0.8) / 0.018, 2));
                pts.push([ox + x * 180, 130 - y * 100]);
            }
            return `<path d="M${pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' L')}" fill="${mspike ? C.orange : C.blue}" fill-opacity="0.12" stroke="${mspike ? C.orange : C.blue}" stroke-width="2"/>` +
                `<line x1="${ox}" x2="${ox + 180}" y1="130" y2="130" stroke="${C.axis}"/>` +
                ['알부민', 'α1', 'α2', 'β', 'γ'].map((l, i) => T(ox + [0.14, 0.32, 0.46, 0.6, 0.82][i] * 180, 142, l, { size: 9.5, fill: C.sub })).join('');
        }
        F.spep = {
            title: '혈청단백 전기영동 — γ영역의 뾰족한 M단백(M-spike)',
            caption: '정상 γ-글로불린은 수많은 형질세포 클론이 만든 다양한 항체라 낮고 넓게 퍼진다(다클론). 다발골수종은 한 클론이 같은 항체만 쏟아내 좁고 높은 봉우리(단클론, M-spike)가 생기고, 나머지 정상 항체는 오히려 줄어 감염이 잘 온다. M단백 양은 종양 부담을 반영해 치료 반응 평가에 쓴다.',
            kind: 'diagram',
            html: svg(420, 200,
                T(100, 12, '정상 (다클론성)', { size: 11.5, weight: 'bold' }) + curve(10, false) +
                T(320, 12, '다발골수종 (단클론 M-spike)', { size: 11.5, weight: 'bold' }) + curve(230, true) +
                T(374, 40, 'M-spike', { size: 10.5, weight: 'bold', anchor: 'start' }) +
                T(210, 172, 'CRAB: 고칼슘혈증 · 신부전(경쇄 원주) · 빈혈(정구성) · 골용해(골주사 X → 저선량 CT·MRI)', { size: 10, fill: C.ink }) +
                T(210, 190, '정상 항체↓(저감마글로불린) → 세균 감염(폐렴·신우신염)', { size: 10, fill: C.sub }),
                '혈청단백 전기영동 M단백')
        };
    })();

    // ===== 33. MGUS · SMM · MM =====
    F.mm_criteria = {
        title: 'MGUS · 무증상골수종 · 다발골수종 — 숫자와 CRAB로 가른다',
        caption: '형질세포 비율과 M단백 양으로 단계를 나누고, 장기 손상(CRAB) 또는 SLiM 바이오마커가 하나라도 있으면 치료가 필요한 다발골수종. 무증상골수종(SMM)은 숫자는 넘었지만 CRAB가 없는 상태 — 관찰.',
        kind: 'table',
        html: table(['', 'MGUS', '무증상골수종(SMM)', '다발골수종(MM)'], [
            ['골수 클론 형질세포', '&lt;10%', '10~60%', '≥10% (또는 형질세포종)'],
            ['혈청 M단백', '&lt;3 g/dL', '≥3 g/dL (또는 소변 ≥500mg/24h)', '대개 있음'],
            ['CRAB · SLiM', '없음', '<b>없음</b>', '<b>1개 이상</b>'],
            ['처치', '관찰 (연 ~1% 진행)', '관찰 (고위험은 임상시험)', '치료']
        ]) + '<p class="hf-note"><b>CRAB</b>: Ca &gt;11 · Cr &gt;2 (CrCl &lt;40) · Hb &lt;10 · 골용해 ≥1 &nbsp;|&nbsp; <b>SLiM</b>: 형질세포 ≥<b>S</b>ixty% · 유리경쇄비 ≥100(<b>Li</b>ght) · <b>M</b>RI 국소병변 &gt;1 &nbsp;|&nbsp; 예후 ISS: β2-MG + 알부민 → R-ISS: + LDH + FISH 고위험(del17p, t(4;14), t(14;16))</p>'
    };

    // ===== 34. 혈우병 유전 =====
    F.hemophilia_x = {
        title: '혈우병 유전 — X연관 열성, 그래서 "외삼촌"이 단서',
        caption: '보인자 엄마(X^h X) × 정상 아빠 → 아들의 1/2이 혈우병, 딸의 1/2이 보인자. 환자 아빠의 딸은 모두 보인자, 아들은 모두 정상. 그래서 남아 + 모계 남성(외삼촌·외할아버지·형제)의 출혈 가족력이 전형적. 약 1/3은 가족력 없는 새 돌연변이.',
        kind: 'diagram',
        html: (function () {
            const male = (x, y, aff, lab) => `<rect x="${x - 13}" y="${y - 13}" width="26" height="26" fill="${aff ? C.red : '#fff'}" stroke="${C.ink}" stroke-width="1.5"/>` + T(x, y + 26, lab, { size: 10 });
            const fem = (x, y, car, lab) => `<circle cx="${x}" cy="${y}" r="13" fill="#fff" stroke="${C.ink}" stroke-width="1.5"/>` + (car ? `<path d="M${x},${y - 13} A13,13 0 0 1 ${x},${y + 13} Z" fill="${C.red}"/>` : '') + T(x, y + 26, lab, { size: 10 });
            let b = '';
            b += fem(150, 30, true, '보인자 엄마') + male(270, 30, false, '정상 아빠');
            b += `<line x1="163" x2="257" y1="30" y2="30" stroke="${C.ink}"/><line x1="210" x2="210" y1="30" y2="72" stroke="${C.ink}"/><line x1="70" x2="350" y1="72" y2="72" stroke="${C.ink}"/>`;
            [[70, 'm', true, '아들: 혈우병'], [163, 'm', false, '아들: 정상'], [257, 'f', true, '딸: 보인자'], [350, 'f', false, '딸: 정상']].forEach(k => {
                b += `<line x1="${k[0]}" x2="${k[0]}" y1="72" y2="92" stroke="${C.ink}"/>`;
                b += k[1] === 'm' ? male(k[0], 105, k[2], k[3]) : fem(k[0], 105, k[2], k[3]);
            });
            b += T(210, 152, '각각 1/2 확률', { size: 10.5, fill: C.sub });
            b += box(10, 168, 400, 70, 'A = VIII 결핍(85%) · B = IX 결핍 · C = XI(상염색체, 경증)\n관절혈증·근육 혈종·근주 후 혈종 · PT 정상, aPTT 연장, 혈소판·BT 정상\n치료: 결핍 인자 보충 · 경증 A는 desmopressin(DDAVP)', C.violet, { size: 10.5, lh: 16, boldFirst: false });
            return svg(420, 246, b, '혈우병 X연관 유전 가계도');
        })()
    };

    // ===== 35. 소아 ITP 치료 =====
    F.itp_peds = {
        title: '소아 ITP — 대부분 저절로 낫는다, 혈소판 수혈은 하지 않는다',
        caption: '바이러스 감염 1~3주 뒤 갑자기 생긴 점상출혈·자반 + 혈소판만 단독 감소(PT·aPTT·Hb·WBC 정상), 아이는 멀쩡해 보임. 항혈소판 항체가 붙은 혈소판을 비장이 제거. 수혈한 혈소판도 바로 파괴되므로 두개내출혈처럼 생명이 위험할 때만.',
        kind: 'diagram',
        html: svg(420, 286,
            box(110, 6, 200, 40, '소아 급성 ITP\n70~80%는 6개월 내 자연관해', C.violet, { size: 10.5 }) +
            elbow(160, 46, 100, 72, { my: 58 }) + elbow(260, 46, 320, 72, { my: 58 }) +
            box(6, 72, 190, 40, '피부 출혈만 · 경미\n→ 관찰', C.aqua, { size: 10.5 }) +
            box(224, 72, 190, 40, '점막·심한 출혈 · 매우 낮은 수치', C.orange, { size: 10.5 }) +
            T(232, 124, '• IVIG — 비장 Fc 수용체 차단\n• 스테로이드 (전 ALL 배제 고려)\n• anti-D — Rh(+)·비장 있는 환자만', { size: 10.5, anchor: 'start', top: true, lh: 16 }) +
            box(6, 130, 190, 54, '혈소판 수혈 ✕\n두개내출혈 등 생명 위협 시만\n(+ 고용량 스테로이드 + IVIG)', C.red, { size: 10, lh: 14 }) +
            box(6, 196, 408, 82, '만성 ITP (12개월 이상) · 이차 치료\nTPO 수용체 작용제(romiplostim 피하, eltrombopag 경구) · rituximab\n비장절제 — 만성 또는 조절 안 되는 두개내출혈, 가능하면 5세 이후\n수술 ≥2주 전 폐렴사슬알균 · 수막알균 · b형 헤모필루스 백신', C.blue, { size: 10.5, lh: 16 }),
            '소아 ITP 치료 흐름도')
    };

    // ===== 36. 소아 ALL 예후 =====
    F.all_prognosis = {
        title: '소아 ALL 예후 인자 — 좋은 쪽 vs 나쁜 쪽',
        caption: '진단 시 나이·백혈구 수·면역형·유전 이상, 그리고 가장 강력한 "초기 치료 반응(MRD)"으로 위험군을 정한다. 재발은 골수 > 중추신경계 > 고환 순. 척수강 내 항암은 HAM(hydrocortisone, Ara-C, MTX).',
        kind: 'table',
        html: table(['', '좋은 예후', '나쁜 예후'], [
            ['나이', '1~9세 (2~9세)', '1세 미만(영아, t(4;11) KMT2A) · 10세 이상'],
            ['진단 시 백혈구', '&lt;50,000/μL', '≥50,000/μL'],
            ['면역형', '전구 B세포', 'T세포 (사춘기 남아, 종격동 종괴·SVC 증후군)'],
            ['염색체·유전자', '고이배수성(hyperdiploidy) · t(12;21) ETV6::RUNX1', '저이배수성 · t(9;22) Ph · t(4;11) · IKZF1 결손'],
            ['치료 반응', '빠른 반응 · MRD 음성', '느린 반응 · MRD 양성'],
            ['성별', '여아', '남아']
        ])
    };

    // ===== 37. AML ELN 2022 =====
    F.aml_eln = {
        title: 'AML 위험군 (ELN 2022) — 관해 후 치료를 가른다',
        caption: '관해유도(7+3: cytarabine + anthracycline) 후, 좋은 위험군은 고용량 cytarabine 공고요법만으로도 충분 → 이식의 높은 이환율을 피한다. 중간·나쁜 위험군은 첫 관해(CR1)에서 동종 조혈모세포이식. APL(t(15;17))은 별도 — ATRA + 비소(ATO)/idarubicin.',
        kind: 'table',
        html: table(['', '유전 이상', '관해 후 치료'], [
            ['좋음', 't(8;21) RUNX1::RUNX1T1 · inv(16)/t(16;16) CBFB::MYH11<br>NPM1 변이 (FLT3-ITD 없음) · CEBPA bZIP 변이', '고용량 cytarabine'],
            ['중간', 'NPM1 + FLT3-ITD · FLT3-ITD 단독 · t(9;11) · 기타', '동종이식 고려'],
            ['나쁨', '복잡핵형 · −5/del(5q) · −7 · −17/abn(17p) · TP53<br>t(6;9) · t(9;22) · inv(3) · KMT2A 재배열<br>ASXL1·RUNX1 등 이차성 변이', 'CR1에서 동종이식']
        ]) + '<p class="hf-note">FAB 연관(족보): 잇몸 침윤·피부 = M4/M5(단핵구) · DIC = M3(APL) · 녹색종(chloroma)·Auer rod = M2 t(8;21) · 여러 Auer rod 묶음(faggot cell) = M3 t(15;17)</p>'
    };

    window.HEM_FIGURES = F;
})();
