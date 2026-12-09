(() => {
  'use strict';

  const {d3} = window;

  const birdIcons = {
    Chicken: {
      body: 'M6 19Q11 20 15 23Q19 17 26 20L28 11Q29 5 33 5Q35 5 36 7Q40 5 41 9Q43 11 41 15L46 17L41 20C42 28 36 34 29 35C18 37 9 32 6 19Z',
      detail: 'M17 25Q24 31 32 25M24 35L22 42M19 42H25M31 35L33 42M30 42H36',
      eye: [37.4, 13.3],
    },
    Duck: {
      body: 'M5 23C13 25 22 25 27 21C30 18 29 14 31 11C33 7 37 6 40 8Q43 10 42 13L48 15Q50 17 46 18H41C39 27 34 32 26 33C17 35 9 31 5 23Z',
      detail: 'M14 25Q22 31 30 25M22 33L20 39M17 39H23M29 33L31 39M28 39H34',
      eye: [38.4, 11.8],
    },
    Quail: {
      body: 'M8 28C7 20 12 15 18 13Q22 11 25 7C30 3 36 5 38 9Q40 12 38 15L44 17L38 19C37 28 33 34 25 35C18 36 11 33 8 28Z',
      detail: 'M15 25Q23 30 30 24M20 35L19 42M16 42H22M27 35L29 42M26 42H32',
      eye: [34, 11.7],
    },
    Goose: {
      body: 'M4 27C13 29 22 29 25 22C27 17 26 9 27 6C28 2 33 1 36 3Q41 5 39 9L46 11Q48 13 44 14H38C36 20 37 27 33 32C28 40 12 40 4 27Z',
      detail: 'M13 29Q22 34 29 27M20 37L19 44M16 44H22M27 37L29 44M26 44H32',
      eye: [35.4, 7.3],
    },
    Parrot: {
      body: 'M16 36C11 33 13 25 15 21C11 17 11 10 15 6C19 1 27 1 32 4C36 6 38 9 37 13Q43 16 37 20Q36 17 33 18C32 26 30 30 27 34L19 45L20 37Z',
      detail: 'M20 20Q25 24 20 33M26 35L26 39H31M28.5 32Q29.6 35 31 37H35',
      eye: [30.5, 9.7],
    },
    Myna: {
      body: 'M5 35L13 24C16 19 23 17 27 15C28 9 32 6 37 7Q43 7 43 13L50 14L44 18C41 28 35 33 26 35L15 37Z',
      detail: 'M15 29Q23 29 31 22M22 36L21 43M18 43H24M29 34L31 42M28 42H34',
      eye: [38.6, 11.7],
    },
  };

  function birdIcon(bird) {
    const {body, detail, eye} = birdIcons[bird];
    return `<g fill="none" stroke="currentColor" stroke-width="1.12" stroke-linecap="round" stroke-linejoin="round">
      <path d="${body}"/><path d="${detail}" stroke-width=".82"/>
      <circle cx="${eye[0]}" cy="${eye[1]}" r=".72" fill="currentColor" stroke="none"/>
    </g>`;
  }
  function symbolFor(classification) {
    if (classification === 'Cross') return d3.symbolDiamond;
    if (classification === 'Species') return d3.symbolSquare;
    return d3.symbolCircle;
  }

  function layoutGroups(eggs, groupColors, rowStep) {
    const eggsByBird = d3.group(eggs, egg => egg.bird);
    let rowIndex = 0;

    return Object.entries(groupColors)
      .filter(([bird]) => eggsByBird.has(bird))
      .map(([bird, color]) => {
        const entries = eggsByBird.get(bird).map(egg => {
          const y = 45 + rowIndex * rowStep;
          rowIndex += 1;
          return {egg, y};
        });
        rowIndex += 0.4;
        return {bird, color, entries, y: d3.mean(entries, entry => entry.y)};
      });
  }

  function ribbonPath(startX, startY, endX, endY, startWidth, endWidth) {
    const distance = endX - startX;
    const bendStart = startX + distance * .43;
    const bendEnd = endX - distance * .43;
    const startTop = startY - startWidth / 2, startBottom = startY + startWidth / 2;
    const endTop = endY - endWidth / 2, endBottom = endY + endWidth / 2;
    return `M${startX},${startTop}C${bendStart},${startTop} ${bendEnd},${endTop} ${endX},${endTop}
      V${endBottom}C${bendEnd},${endBottom} ${bendStart},${startBottom} ${startX},${startBottom}Z`;
  }

  window.drawBreedChart = function drawBreedChart(
    svgElement,
    {eggs, groupColors, selected, onOpen, fillForEgg, showTooltip, hideTooltip},
  ) {
    const compact = window.matchMedia('(max-width: 640px)').matches;
    const width = compact ? Math.max(280, svgElement.parentElement.clientWidth) : 940;
    const height = compact ? 870 : 840;
    const sourceX = compact ? 72 : 211;
    const sourceWidth = compact ? 9 : 16;
    const markerX = compact ? Math.min(154, width - 158) : 515;
    const ribbonWidth = compact ? 9.5 : 12;
    const ribbonStep = ribbonWidth + (compact ? .7 : .9);
    const rowStep = compact ? 52 : 50;
    const groups = layoutGroups(eggs, groupColors, rowStep);
    const svg = d3.select(svgElement)
      .classed('breed-tree', true)
      .classed('is-compact', compact)
      .attr('viewBox', `0 0 ${width} ${height}`);

    const groupNodes = svg.selectAll('.breed-tree-group')
      .data(groups, group => group.bird)
      .join(enter => {
        const group = enter.append('g').attr('class', 'breed-tree-group').attr('role', 'group');
        const header = group.append('g').attr('class', 'breed-group-header');
        header.append('g').attr('class', 'bird-icon').attr('aria-hidden', 'true')
          .html(({bird}) => birdIcon(bird));
        header.append('text').attr('class', 'breed-group-label');
        group.append('defs').attr('class', 'breed-ribbon-palette');
        group.append('rect').attr('class', 'breed-ribbon-source').attr('rx', 2).attr('aria-hidden', 'true');
        group.append('g').attr('class', 'breed-branches').attr('aria-hidden', 'true');
        group.append('g').attr('class', 'breed-entries');
        return group;
      })
      .attr('aria-label', ({bird}) => bird)
      .style('--group-color', ({color}) => color);

    groupNodes.select('.breed-group-header')
      .attr('transform', ({y}) => `translate(${compact ? 34 : 48},${y})`);
    groupNodes.select('.breed-group-label')
      .attr('text-anchor', compact ? 'middle' : 'start')
      .attr('x', compact ? 0 : 42)
      .attr('y', 0)
      .text(({bird}) => bird)
      .attr('y', function() {
        const {y, height} = this.getBBox();
        return -y - height / 2;
      });

    if (!compact) {
      groupNodes.select('.bird-icon').attr('transform', function() {
        const {x, y, width, height} = this.firstElementChild.getBBox();
        const scale = Math.min(40 / width, 37 / height);
        return `translate(${-(x + width / 2) * scale},${-(y + height / 2) * scale}) scale(${scale})`;
      });
    }

    groupNodes.each(function(group) {
      const node = d3.select(this);
      const sourceHeight = (group.entries.length - 1) * ribbonStep + ribbonWidth;
      const sourceTop = group.y - sourceHeight / 2;
      const ribbonId = ({egg}) => `breed-ribbon-${egg.id}`;
      node.select('.breed-ribbon-source')
        .attr('x', sourceX).attr('y', sourceTop)
        .attr('width', sourceWidth).attr('height', sourceHeight);

      const gradients = node.select('.breed-ribbon-palette').selectAll('linearGradient')
        .data(group.entries, ({egg}) => egg.id)
        .join(enter => {
          const gradient = enter.append('linearGradient').attr('x2', '100%');
          gradient.append('stop').attr('class', 'breed-ribbon-origin').attr('offset', '0%');
          gradient.append('stop').attr('class', 'breed-ribbon-tip').attr('offset', '100%');
          return gradient;
        })
        .attr('id', ribbonId);
      gradients.select('.breed-ribbon-origin').style('--ribbon-color', group.color);
      gradients.select('.breed-ribbon-tip')
        .style('--ribbon-color', ({egg}) => d3.interpolateRgb(group.color, fillForEgg(egg))(.65));

      node.select('.breed-branches').selectAll('.breed-branch')
        .data(group.entries, ({egg}) => egg.id)
        .join('path')
        .attr('class', 'breed-branch')
        .classed('is-selected', ({egg}) => egg.id === selected)
        .attr('fill', entry => `url(#${ribbonId(entry)})`)
        .attr('d', ({y}, index) => ribbonPath(
          sourceX + sourceWidth - .4, sourceTop + ribbonWidth / 2 + index * ribbonStep,
          markerX, y, ribbonWidth, ribbonWidth * .8,
        ));

      const entries = node.select('.breed-entries').selectAll('.breed-node')
        .data(group.entries, ({egg}) => egg.id)
        .join(enter => {
          const entry = enter.append('g').attr('class', 'breed-node')
            .attr('role', 'button').attr('tabindex', 0);
          entry.append('rect').attr('class', 'breed-row')
            .attr('x', -13).attr('y', -20).attr('rx', 4);
          entry.append('path').attr('class', 'breed-marker');
          entry.append('text').attr('class', 'breed-entry-name').attr('x', 23).attr('y', 5);
          return entry;
        })
        .attr('data-breed-id', ({egg}) => egg.id)
        .attr('aria-pressed', ({egg}) => String(egg.id === selected))
        .attr('aria-label', ({egg}) => `${egg.name}, ${egg.bird} ${egg.classification}. View egg profile.`)
        .attr('transform', ({y}) => `translate(${markerX},${y})`);

      entries.select('.breed-row')
        .attr('width', width - markerX - 5)
        .attr('height', compact ? 51 : 41);
      entries.select('.breed-marker')
        .attr('d', ({egg}) => d3.symbol(symbolFor(egg.classification), 225)())
        .each(function({egg}) {
          const fill = fillForEgg(egg);
          d3.select(this).attr('fill', fill).attr('stroke', d3.interpolateRgb(fill, '#283227')(0.64));
        });
      entries.select('.breed-entry-name').text(({egg}) => egg.name);

      const describe = egg => `<strong>${egg.name}</strong><small>${egg.classification} · ${egg.colors.join(' / ')} shell</small>`;
      entries.on('pointerenter focus', function(event, {egg}) {
        showTooltip?.(describe(egg), event, this);
      }).on('pointerleave blur', hideTooltip ?? null)
        .on('click', (event, {egg}) => onOpen(egg.id, false))
        .on('keydown', (event, {egg}) => {
          if (event.key !== ' ' && event.key !== 'Enter') return;
          event.preventDefault();
          onOpen(egg.id, true);
        });
    });
  };
})();
