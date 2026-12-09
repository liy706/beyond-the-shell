(() => {
  'use strict';
  const {eggs, sources, mass_reference: mass} = window.EGG_DATA;
  const $ = id => document.getElementById(id);
  const state = {bird: 'All', color: 'All', pattern: 'All', selected: 'budgerigar', focused: null, a: 'leghorn', b: 'goose', relative: true};
  const birds = ['All', ...new Set(eggs.map(egg => egg.bird))];
  const byId = id => eggs.find(e => e.id === id);
  const massFor = bird => mass.find(m => m.bird === bird);
  const studyMean = row => row.kind === 'study_mean';
  const referenceMass = row => studyMean(row) ? row.mean : (row.min + row.max) / 2;
  const rangeText = row => studyMean(row) ? `${row.mean.toFixed(2)} g` : `${row.min}–${row.max} g`;
  const massText = bird => rangeText(massFor(bird));
  const massContext = bird => studyMean(massFor(bird)) ? 'Study mean' : `${bird} group`;
  const shellPalette = {White:'#f1ece2',Blue:'#b7d0d8',Green:'#b3c2a1',Pink:'#dfb5b1',Dark:'#626a63'};
  const defaultIllustratedColor = {easter:'Green',runner:'Blue-green',cayuga:'Black / gray'};
  const illustratedColor = (egg,filter='All') => filter!=='All' && egg.colors.includes(filter) ? (filter==='Dark'?'Black / gray':filter) : (defaultIllustratedColor[egg.id] || egg.colors[0]);
  const illustratedHex = (egg,filter='All') => egg.colors.length>1 && filter!=='All' && egg.colors.includes(filter) ? (shellPalette[filter] || egg.hex) : egg.hex;
  let uniqueId = 0;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const stage = document.querySelector('.atlas-stage');
  const canvasHost = $('egg-canvas');
  const openingStage = $('opening-stage');
  const focusStyle = {selectedScale:1.23, mutedScale:.84, mutedOpacity:.43, duration:.34};
  const eggScene = window.createEggScene?.(canvasHost, {openingStage, focusStyle});
  stage.style.setProperty('--egg-selected-scale', focusStyle.selectedScale);
  stage.style.setProperty('--egg-muted-scale', focusStyle.mutedScale);
  stage.style.setProperty('--egg-muted-opacity', focusStyle.mutedOpacity);
  stage.style.setProperty('--egg-focus-duration', `${focusStyle.duration}s`);
  const openingProgress = window.eggOpeningProgress;
  const page = document.documentElement;
  const chrome = document.querySelectorAll('body > header, body > main, body > footer, body > .skip-link');
  let openingActive = false;
  let openingEndTimer = 0;
  let meadowPreparation;
  let returnToReplay = false;
  let initialSection = document.getElementById(window.location.hash.slice(1));
  let atlasItems = [];
  let atlasWidth = 900;
  let atlasHeight = 710;
  let atlasCenterY = 333;
  let atlasBaseScale = 1;
  let atlasRadiusX = 281;
  let atlasRadiusY = 247;
  let atlasCompact = false;
  const relativeScale = egg => Math.cbrt(referenceMass(massFor(egg.bird)) / 55);
  const visualScale = egg => atlasBaseScale * (state.relative ? relativeScale(egg) : 1);
  const behavior = () => reducedMotion.matches ? 'auto' : 'smooth';
  function ringSlots() {
    const start = -Math.PI / 2;
    const turn = 2 * Math.PI;
    const sizes = eggs.map(visualScale);
    const point = angle => ({x:atlasRadiusX * Math.cos(angle), y:atlasRadiusY * Math.sin(angle)});
    function trace(gap) {
      const angles = [start];
      for (let i = 0; i < sizes.length; i++) {
        const from = angles[i];
        const origin = point(from);
        const sizesTogether = sizes[i] + sizes[(i + 1) % sizes.length];
        let low = from;
        let high = from + Math.PI / 2;
        for (let step = 0; step < 18; step++) {
          const angle = (low + high) / 2;
          const target = point(angle);
          const dx = target.x - origin.x;
          const dy = target.y - origin.y;
          const distance = Math.hypot(dx, dy);
          const shellSupport = Math.hypot(38 * dx, 52 * dy) / distance;
          if (distance - shellSupport * sizesTogether < gap) low = angle;
          else high = angle;
        }
        angles.push((low + high) / 2);
      }
      return angles;
    }
    let low = 0;
    let high = turn * Math.max(atlasRadiusX, atlasRadiusY) / eggs.length;
    for (let step = 0; step < 20; step++) {
      const gap = (low + high) / 2;
      if (trace(gap).at(-1) < start + turn) low = gap;
      else high = gap;
    }
    const angles = trace((low + high) / 2);
    return new Map(eggs.map((egg, index) => {
      const angle = angles[index];
      const {x,y} = point(angle);
      return [egg.id, {angle, x:atlasWidth / 2 + x, y:atlasCenterY + y, scale:sizes[index]}];
    }));
  }
  function placeEggLabels(node, slot, move) {
    const name = node.querySelector('.egg-name');
    const xDirection = Math.cos(slot.angle);
    const yDirection = Math.sin(slot.angle);
    const gap = atlasCompact ? 11 : 21;
    const halfWidth = gap + 38 * slot.scale * focusStyle.selectedScale;
    const halfHeight = gap + 52 * slot.scale * focusStyle.selectedScale;
    const lineStep = atlasCompact ? 16 : 19;
    const lines = [...name.querySelectorAll('tspan')];
    const textWidth = Math.max(...lines.map(line => line.getComputedTextLength()));
    let anchor = xDirection > .25 ? 'start' : xDirection < -.25 ? 'end' : 'middle';
    let x = slot.x + xDirection * halfWidth;
    let y = slot.y + yDirection * halfHeight;
    if (atlasCompact && anchor === 'end' && x - textWidth < 8) {
      anchor = 'start';
      x = slot.x + halfWidth;
    } else if (atlasCompact && anchor === 'start' && x + textWidth > atlasWidth - 8) {
      anchor = 'end';
      x = slot.x - halfWidth;
    }
    const leftSpace = anchor === 'start' ? 0 : anchor === 'middle' ? textWidth / 2 : textWidth;
    const rightSpace = textWidth - leftSpace;
    x = Math.max(8 + leftSpace, Math.min(x, atlasWidth - 8 - rightSpace));
    y = Math.max(18, Math.min(y, atlasHeight - 9 - lines.length * lineStep));
    move(d3.select(name)).attr('transform', `translate(${x - slot.x},${y - slot.y})`);
    name.setAttribute('text-anchor', anchor);
  }
  function syncScale(animate = true) {
    $('scale-toggle').setAttribute('aria-checked', String(state.relative));
    $('equal-label').classList.toggle('active', !state.relative);
    $('relative-label').classList.toggle('active', state.relative);
    const slots = ringSlots();
    const items = atlasItems.map(item => ({...item, ...slots.get(item.id)}));
    const nodes = d3.selectAll('#egg-ring .egg-node');
    const duration = animate && !reducedMotion.matches ? 880 : 0;
    const smoothStep = t => t * t * (3 - 2 * t);
    const move = selection => duration ? selection.interrupt().transition().duration(duration).ease(smoothStep) : selection.interrupt();
    const positioned = move(nodes).attr('transform', egg => {
      const {x,y} = slots.get(egg.id);
      return `translate(${x},${y})`;
    });
    if (duration) positioned.on('end.specimen', ({id}) => {
      if (id === state.focused) placeSpecimen();
    });
    move(nodes.select('.egg-art')).attr('transform', egg => `scale(${slots.get(egg.id).scale})`);
    nodes.each(function(egg) {
      const slot = slots.get(egg.id);
      const hitWidth = Math.max(atlasCompact ? 46 : 50, 76 * slot.scale + 8);
      const hitHeight = Math.max(atlasCompact ? 50 : 54, 100 * slot.scale + 8);
      const node = d3.select(this);
      move(node.select('.egg-hit')).attr('x', -hitWidth / 2).attr('y', -hitHeight / 2)
        .attr('width', hitWidth).attr('height', hitHeight);
      placeEggLabels(this, slot, move);
    });
    move(d3.selectAll('#egg-ring .orbit-slot')).attr('cx', egg => slots.get(egg.id).x)
      .attr('cy', egg => slots.get(egg.id).y);
    if (!openingActive) eggScene?.update(items, atlasWidth, atlasHeight, atlasCenterY, animate);
  }
  function revealInitialSection() {
    if (!initialSection) return;
    initialSection.scrollIntoView({behavior:'instant'});
    initialSection = null;
  }
  function prepareMeadow() {
    meadowPreparation ??= Promise.resolve(eggScene ? window.prepareMeadowBirdModels?.() : undefined)
      .catch(() => {})
      .then(() => {
        try {
          window.createMeadowWalk?.($('meadow'), {eggs, massFor, onOpen: openFromTree});
        } catch (err) {
          $('meadow').hidden = true;
          console.error('The meadow could not open.', err);
        }
      });
    return meadowPreparation;
  }
  function finishOpening(focusMain = false) {
    if (!openingActive) return;
    prepareMeadow();
    clearTimeout(openingEndTimer);
    openingActive = false;
    stage.prepend(canvasHost);
    eggScene.stop();
    stage.classList.toggle('has-3d', openingStage.classList.contains('has-3d'));
    openingStage.classList.remove('has-3d');
    chrome.forEach(element => { element.inert = false; });
    page.classList.remove('opening-pending');
    page.classList.add('opening-settled');
    syncScale(false);
    revealInitialSection();
    if (!compareScene) {
      compareObserver.unobserve(compareCanvas);
      compareObserver.observe(compareCanvas);
    }
    if (returnToReplay) $('replay-animation').focus({preventScroll:true});
    else if (focusMain) {
      prepareMeadow().then(() => {
        if (document.activeElement !== document.body) return;
        const start = document.querySelector('[data-walk="start"]');
        const target = $('meadow').hidden ? $('atlas') : start;
        target.focus({preventScroll:true});
      });
    }
    returnToReplay = false;
  }
  function playOpening(replay = false) {
    if (!eggScene || reducedMotion.matches || openingActive) return false;
    closeSpecimen();
    hideTooltip();
    eggScene.stop();
    eggScene.setFocus(null);
    openingActive = true;
    returnToReplay = replay;
    page.classList.remove('opening-settled');
    page.classList.add('opening-pending');
    chrome.forEach(element => { element.inert = true; });
    openingStage.classList.toggle('has-3d', stage.classList.contains('has-3d'));
    stage.classList.remove('has-3d');
    openingStage.append(canvasHost);
    const viewSize = 660;
    const center = viewSize / 2;
    const radius = 254;
    const prepared = replay ? 0 : openingProgress.preparationShare;
    const report = fraction => openingProgress.report(prepared + (1 - prepared) * fraction);
    report(0);
    const items = eggs.map((egg, index) => {
      const angle = -Math.PI / 2 + index * 2 * Math.PI / eggs.length;
      return {id:egg.id, x:center + Math.cos(angle) * radius, y:center + Math.sin(angle) * radius,
        color:egg.hex, pattern:egg.pattern, scale:1};
    });
    eggScene.update(items, viewSize, viewSize, center, false);
    const complete = completed => {
      if (completed) openingEndTimer = setTimeout(finishOpening, 160);
      else finishOpening();
    };
    if (!eggScene.intro(complete, report)) finishOpening();
    return true;
  }
  $('scale-toggle').addEventListener('click', () => {
    state.relative = !state.relative;
    syncScale();
  });
  $('replay-animation').hidden = reducedMotion.matches || !eggScene;
  $('replay-animation').addEventListener('click', () => playOpening(true));
  $('skip-opening').addEventListener('click', () => finishOpening(true));
  reducedMotion.addEventListener('change', () => {
    $('replay-animation').hidden = reducedMotion.matches || !eggScene;
    if (reducedMotion.matches) {
      finishOpening();
      syncScale(false);
    }
  });
  const eggPath = 'M0,-48 C-13.5,-48 -30.3,-23 -33.7,-1 C-38.7,27 -24.4,48 0,48 C24.4,48 38.7,27 33.7,-1 C30.3,-23 13.5,-48 0,-48 Z';
  function artwork(e, colorFilter='All') {
    const uid = `shell-${++uniqueId}`;
    const shellHex = illustratedHex(e,colorFilter);
    const light = d3.interpolateRgb(shellHex,'#fffdf5')(.53);
    const mid = d3.interpolateRgb(shellHex,'#fffdf5')(.15);
    const shade = d3.interpolateRgb(shellHex,'#4b4035')(.19);
    const edge = d3.interpolateRgb(shellHex,'#3b352e')(.32);
    let seed = [...e.id].reduce((n,c)=>n*31+c.charCodeAt(0),17) >>> 0;
    const rand = () => {seed = (Math.imul(1664525,seed)+1013904223)>>>0; return seed/4294967296;};
    let grain = '', spots = '';
    for(let i=0;i<260;i++) {
      const x=rand()*74-37,y=rand()*100-48,r=.13+rand()*.30;
      grain += `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${r.toFixed(2)}" fill="${i%3===0?'#fffdf3':'#4a3527'}" opacity="${(.035+rand()*.10).toFixed(3)}"/>`;
    }
    if(e.pattern === 'Mottled') {
      const blob = d3.line().curve(d3.curveBasisClosed);
      const pigments=['#55402e','#69503a','#795b3e','#493a2b'];
      for(let i=0;i<43;i++) {
        const cx=rand()*72-36,cy=rand()*96-45,rx=1+rand()*3.6,ry=1.2+rand()*4.3,n=7;
        const points=Array.from({length:n},(_,j)=>{const a=j/n*Math.PI*2,r=.55+rand()*.7;return [cx+Math.cos(a)*rx*r,cy+Math.sin(a)*ry*r];});
        spots+=`<path d="${blob(points)}" fill="${pigments[i%4]}" opacity="${(.60+rand()*.33).toFixed(2)}"/>`;
      }
      for(let i=0;i<75;i++)spots+=`<circle cx="${(rand()*74-37).toFixed(2)}" cy="${(rand()*98-46).toFixed(2)}" r="${(.25+rand()*.8).toFixed(2)}" fill="#67503a" opacity="${(.20+rand()*.45).toFixed(2)}"/>`;
    }
    return `<defs>
      <radialGradient id="${uid}" cx="29%" cy="25%" r="86%" fx="27%" fy="23%"><stop stop-color="${light}"/><stop offset=".28" stop-color="${mid}"/><stop offset=".60" stop-color="${shellHex}"/><stop offset=".86" stop-color="${shade}"/><stop offset="1" stop-color="${edge}"/></radialGradient>
      <radialGradient id="${uid}-glow" cx="30%" cy="25%" r="60%"><stop stop-color="#fffdf5" stop-opacity=".27"/><stop offset=".7" stop-color="#fffdf5" stop-opacity="0"/></radialGradient>
      <radialGradient id="${uid}-shadow"><stop stop-color="#000" stop-opacity=".22"/><stop offset=".62" stop-color="#000" stop-opacity=".055"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
      <clipPath id="${uid}-clip"><path d="${eggPath}"/></clipPath>
    </defs><ellipse class="shell-shadow" cx="0" cy="49" rx="33" ry="6" fill="url(#${uid}-shadow)"/><path class="shell-shape" data-shell-color="${illustratedColor(e,colorFilter)}" data-shell-hex="${shellHex}" d="${eggPath}" fill="url(#${uid})" stroke="${shade}" stroke-width=".35"/><g clip-path="url(#${uid}-clip)">${spots}${grain}<path d="${eggPath}" fill="url(#${uid}-glow)"/></g>`;
  }
  function standalone(e, cls, colorFilter='All') {
    return `<svg class="${cls}" viewBox="-45 -54 90 120" role="img" aria-label="Schematic ${e.name} egg shown in ${illustratedColor(e,colorFilter).toLowerCase()}; documented colors: ${e.colors.join(', ')}${e.pattern === 'Mottled' ? ', mottled' : ''}">${artwork(e,colorFilter)}</svg>`;
  }
  function tooltip(html, event, element) {
    const t = $('tooltip'); t.innerHTML = html; t.hidden = false;
    const rect = element?.getBoundingClientRect();
    let left = event?.clientX != null && event.type !== 'focus' ? event.clientX + 17 : (rect?.right || 15)+10;
    let top = event?.clientY != null && event.type !== 'focus' ? event.clientY+15 : (rect?.top || 15);
    left = Math.min(left, window.innerWidth-t.offsetWidth-12); top = Math.min(top,window.innerHeight-t.offsetHeight-12);
    t.style.left = `${Math.max(10,left)}px`;t.style.top = `${Math.max(10,top)}px`;
  }
  const hideTooltip = () => {$('tooltip').hidden = true;};
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    hideTooltip();
    if (openingActive) finishOpening(true);
    else if (state.focused) closeSpecimen(true);
  });
  window.addEventListener('scroll', hideTooltip, {passive:true});
  function setFilter(type,value) {state[type] = value; renderAtlas();renderBreeds();}
  birds.forEach(bird => {
    const button = document.createElement('button');
    button.type='button';button.dataset.bird=bird;
    button.textContent = bird;
    button.addEventListener('click',()=>setFilter('bird',bird));
    $('bird-filters').append(button);
  });
  $('color-filter').addEventListener('change',e=>setFilter('color',e.target.value));
  $('pattern-filter').addEventListener('change',e=>setFilter('pattern',e.target.value));
  function reset() {state.bird=state.color=state.pattern='All';$('color-filter').value='All';$('pattern-filter').value='All';renderAtlas();renderBreeds();}
  for (const id of ['reset', 'empty-reset']) {
    $(id).addEventListener('click', () => {
      reset();
      $('bird-filters').querySelector('button').focus({preventScroll:true});
    });
  }
  function renderAtlas() {
    hideTooltip();
    const shown = eggs.filter(e => (state.bird==='All'||e.bird===state.bird) && (state.color==='All'||e.colors.includes(state.color)) && (state.pattern==='All'||e.pattern===state.pattern));
    if (state.focused && !shown.some(egg => egg.id === state.focused)) closeSpecimen();
    if (shown.length && !shown.some(egg => egg.id === state.selected)) state.selected = shown[0].id;
    document.querySelectorAll('[data-bird]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.bird===state.bird)));
    const countText = `${shown.length} of ${eggs.length} eggs`;
    $('ring-count').textContent = countText;
    $('ring-count').hidden = !shown.length || shown.length === eggs.length;
    $('result-count').textContent = countText;
    $('reset').hidden = shown.length === eggs.length && [state.bird, state.color, state.pattern].every(value => value === 'All');
    $('empty-state').hidden = shown.length > 0;
    stage.classList.toggle('is-empty', shown.length === 0);
    const small = stage.clientWidth < 670;
    atlasCompact = small;
    atlasWidth = small ? 420 : 900;
    atlasHeight = small ? 434 : 680;
    atlasBaseScale = small ? 0.60 : 1.14;
    atlasCenterY = small ? 214 : 325;
    atlasRadiusX = small ? 137 : 281;
    atlasRadiusY = small ? 137 : 247;
    const svg = d3.select('#egg-ring').attr('viewBox', `0 0 ${atlasWidth} ${atlasHeight}`);
    stage.classList.toggle('is-small', small);
    const visible = new Set(shown.map(egg => egg.id));
    svg.selectAll('.orbit-slot').data(eggs, egg => egg.id).join('circle')
      .attr('class', 'orbit-slot').attr('r', small ? 2 : 3).attr('fill', '#c5cbbb')
      .attr('opacity', egg => visible.has(egg.id) ? 0 : .7);
    atlasItems = shown.map(egg => ({id:egg.id, color:illustratedHex(egg,state.color), pattern:egg.pattern}));
    const nameLines=e=>{
      if(small){const names={leghorn:['White','Leghorn'],plymouth:['Plymouth','Rock'],rhode:['Rhode','Island Red'],easter:['Easter','Egger'],runner:['Indian','Runner'],quail:['Japanese','quail'],goose:['Chinese','goose'],myna:['Crested','myna']};return names[e.id]||[e.name];}
      const words=e.name.split(' ');return e.name.length>13&&words.length>1?[words.slice(0,-1).join(' '),words.at(-1)]:[e.name];
    };
    const nodes=svg.selectAll('.egg-node').data(shown,e=>e.id).join(enter=>{
      const g=enter.append('g');
      g.append('rect').attr('class','egg-hit').attr('fill','transparent').attr('x',-46).attr('y',-64).attr('width',92).attr('height',132);
      g.append('g').attr('class','egg-art').append('g').attr('class','egg-body');
      g.append('text').attr('class','egg-name').attr('aria-hidden','true');return g;
    }).attr('class','egg-node').attr('data-egg-id',e=>e.id).attr('role','button').attr('tabindex',0).attr('aria-controls','egg-detail').attr('aria-expanded',e=>String(e.id===state.focused)).attr('aria-label',e=>`${e.name}, ${e.bird}, ${e.colors.join(' or ')} shell. ${massContext(e.bird)} ${massText(e.bird)}. Select for details.`);
    nodes.select('.egg-body').html(e=>artwork(e,state.color));
    nodes.select('.egg-name').each(function(egg) {
      d3.select(this).selectAll('tspan').data(nameLines(egg)).join('tspan')
        .attr('x', 0).attr('dy', (_, i) => i ? '1.15em' : 0).text(line => line);
    });
    const info=e=>`<strong>${e.name}</strong><small>${e.colors.join(' / ')}${e.pattern === 'Mottled' ? ' · mottled' : ''}<br>${massContext(e.bird)} · ${massText(e.bird)}</small>`;
    const showEggTip = function(event, e) {
      if (!state.focused && event.pointerType === 'mouse') tooltip(info(e), event, this);
    };
    nodes.on('pointerenter pointermove', showEggTip).on('pointerleave', hideTooltip)
      .on('click', (event, e) => selectEgg(e.id))
      .on('keydown', (event, e) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        selectEgg(e.id, true);
      });
    syncScale(false);
    syncFocus();
  }

  let photoType = 'egg';
  const profile = $('egg-detail');
  const photoTabs = {egg:$('egg-photo-tab'), bird:$('bird-photo-tab')};
  function syncFocus() {
    stage.classList.toggle('has-focus', Boolean(state.focused));
    d3.selectAll('.egg-node').classed('selected', egg => egg.id === state.focused)
      .classed('is-muted', egg => Boolean(state.focused) && egg.id !== state.focused)
      .attr('aria-expanded', egg => String(egg.id === state.focused));
    eggScene?.setFocus(state.focused);
    if (state.focused) placeSpecimen();
  }
  function placeSpecimen() {
    const bounds = stage.querySelector('.egg-node.selected .egg-hit')?.getBoundingClientRect();
    if (!bounds) return;
    const width = document.documentElement.clientWidth;
    const height = window.innerHeight;
    const onLeft = bounds.left + bounds.width / 2 < width / 2;
    const roomAbove = bounds.top;
    const roomBelow = height - bounds.bottom;
    profile.dataset.side = onLeft ? 'right' : 'left';
    profile.dataset.dock = roomAbove > roomBelow ? 'top' : 'bottom';
    profile.style.setProperty('--specimen-inline-room', `${onLeft ? width - bounds.right : bounds.left}px`);
    profile.style.setProperty('--specimen-block-room', `${Math.max(roomAbove, roomBelow) - 22}px`);
  }
  function closeSpecimen(returnFocus = false) {
    if (!state.focused) return;
    const node = document.querySelector(`[data-egg-id="${state.focused}"]`);
    state.focused = null;
    profile.hidden = true;
    syncFocus();
    if (returnFocus) node?.focus({preventScroll:true});
  }
  function selectEgg(id, fromKeyboard = false) {
    hideTooltip();
    if (state.focused === id) {
      closeSpecimen(fromKeyboard);
      return;
    }
    state.selected = state.focused = id;
    photoType = 'egg';
    profile.scrollTop = 0;
    renderProfile(byId(id));
    profile.hidden = false;
    syncFocus();
    if (!reducedMotion.matches) {
      profile.getAnimations().forEach(animation => animation.cancel());
      profile.animate([{opacity:.4, transform:'translateY(6px)'}, {opacity:1, transform:'translateY(0)'}],
        {duration:200, easing:'ease-out'});
    }
    renderBreeds();
    if (fromKeyboard) $('close-specimen').focus({preventScroll:true});
  }
  function renderProfile(egg) {
    const source = sources[egg.source_id];
    $('specimen-name').textContent = egg.name;
    $('specimen-mass').textContent = `${massText(egg.bird)} · ${massContext(egg.bird)}`;
    $('specimen-traits').textContent = `${egg.colors.join(' / ')} shell${egg.pattern === 'Mottled' ? ' · Mottled' : ''}`;
    $('specimen-description').textContent = egg.description;
    $('specimen-source').href = source.url;
    renderPhoto(egg);
  }
  function renderPhoto(egg) {
    const panel = $('specimen-photo');
    const asset = window.EGG_PHOTOS?.[egg.id]?.[photoType];
    panel.replaceChildren();
    panel.setAttribute('aria-labelledby', photoTabs[photoType].id);
    for (const [type, tab] of Object.entries(photoTabs)) {
      tab.setAttribute('aria-selected', String(type === photoType));
      tab.tabIndex = type === photoType ? 0 : -1;
    }
    if (!asset?.file) {
      const note = document.createElement('p');
      note.className = 'photo-unavailable';
      note.textContent = 'No verified photo for this entry.';
      panel.append(note);
      return;
    }
    const figure = document.createElement('figure');
    const image = new Image();
    image.src = asset.file;
    image.alt = asset.title;
    image.decoding = 'async';
    const photoLink = document.createElement('a');
    photoLink.href = asset.url;
    photoLink.target = '_blank';
    photoLink.rel = 'noopener';
    if (asset.displayRatio) {
      const crop = document.createElement('span');
      crop.className = 'photo-crop';
      crop.style.aspectRatio = asset.displayRatio;
      crop.append(image);
      photoLink.append(crop);
    } else {
      photoLink.append(image);
    }
    figure.append(photoLink);
    const caption = document.createElement('figcaption');
    const source = document.createElement('a');
    source.href = asset.url;
    source.target = '_blank';
    source.rel = 'noopener';
    source.textContent = [asset.credit, asset.license].filter(Boolean).join(' · ');
    if (asset.note) {
      const context = document.createElement('span');
      context.className = 'photo-context';
      context.textContent = asset.note;
      caption.append(context);
    }
    caption.append(source);
    figure.append(caption);
    panel.append(figure);
  }
  for (const [type, tab] of Object.entries(photoTabs)) {
    tab.addEventListener('click', () => {
      if (!state.focused) return;
      photoType = type;
      renderPhoto(byId(state.focused));
    });
    tab.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      const peer = photoTabs[type === 'egg' ? 'bird' : 'egg'];
      peer.click();
      peer.focus();
    });
  }
  $('close-specimen').addEventListener('click', () => closeSpecimen(true));
  $('add-compare').addEventListener('click', () => {
    if (!state.focused) return;
    state.b = state.focused;
    $('compare-b').value = state.b;
    closeSpecimen();
    renderComparison();
    $('compare').scrollIntoView({behavior:behavior()});
    $('compare-b').focus({preventScroll:true});
  });
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting && state.focused && !profile.contains(document.activeElement)) closeSpecimen();
  }).observe(stage);

  const compareSlots = ['a', 'b'];
  const compareCanvas = $('compare-canvas');
  let compareScene;
  const compareIds = slot => `compare-${slot}`;

  function updateCompareModels() {
    const width = compareCanvas.clientWidth;
    const height = compareCanvas.clientHeight;
    if (!width || !height) return;
    const largest = Math.max(...mass.map(row => Math.cbrt(referenceMass(row) / 55)));
    const baseScale = Math.min((height - 33) / (96 * largest), (width / 2 - 20) / (79 * largest), 1.7);
    const baseline = height - 18;
    const items = compareSlots.map((slot, index) => {
      const egg = byId(state[slot]);
      const scale = baseScale * relativeScale(egg);
      const fallback = $(`compare-fallback-${slot}`);
      fallback.style.setProperty('--model-scale', scale);
      return {id:compareIds(slot), textureId:egg.id, x:width * (index === 0 ? .25 : .75),
        y:baseline - 48 * scale, scale, color:egg.hex, pattern:egg.pattern};
    });
    compareScene?.update(items, width, height, height / 2, false);
  }

  function initializeComparison() {
    compareScene = window.createEggScene?.(compareCanvas, {comparison:true});
    if (!compareScene) return;
    $('studio-controls').hidden = false;
    compareSlots.forEach(slot => { $(`rotate-${slot}`).hidden = false; });
    updateCompareModels();
  }
  new ResizeObserver(updateCompareModels).observe(compareCanvas);
  const compareObserver = new IntersectionObserver(([entry]) => {
    if (openingActive || !entry.isIntersecting) return;
    compareObserver.disconnect();
    initializeComparison();
  }, {rootMargin:'200px'});
  compareObserver.observe(compareCanvas);

  compareSlots.forEach(slot => {
    const select = $(compareIds(slot));
    eggs.forEach(egg => select.add(new Option(egg.name, egg.id)));
    select.value = state[slot];
    select.addEventListener('change', event => {
      state[slot] = event.target.value;
      renderComparison();
    });
    const rotationTarget = $(`rotate-${slot}`);
    let drag = null;
    rotationTarget.addEventListener('pointerdown', event => {
      if (event.button !== 0 || drag) return;
      rotationTarget.setPointerCapture(event.pointerId);
      drag = {id:event.pointerId, x:event.clientX, y:event.clientY};
    });
    rotationTarget.addEventListener('pointermove', event => {
      if (drag?.id !== event.pointerId) return;
      compareScene?.rotate(compareIds(slot), event.clientX - drag.x, event.clientY - drag.y);
      drag.x = event.clientX;
      drag.y = event.clientY;
    });
    rotationTarget.addEventListener('lostpointercapture', () => { drag = null; });
    const arrows = {ArrowLeft:[-18,0], ArrowRight:[18,0], ArrowUp:[0,-18], ArrowDown:[0,18]};
    rotationTarget.addEventListener('keydown', event => {
      const movement = arrows[event.key];
      if (!movement) return;
      event.preventDefault();
      compareScene?.rotate(compareIds(slot), ...movement);
    });
  });
  $('reset-comparison-view').addEventListener('click', () => compareScene?.resetView());
  document.querySelectorAll('[data-pair]').forEach(button => button.addEventListener('click', () => {
    [state.a, state.b] = button.dataset.pair.split(',');
    compareSlots.forEach(slot => { $(compareIds(slot)).value = state[slot]; });
    renderComparison();
  }));
  function renderComparison() {
    document.querySelectorAll('[data-pair]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.pair === `${state.a},${state.b}`)));
    compareSlots.forEach(slot => {
      const egg = byId(state[slot]);
      const row = massFor(egg.bird);
      $(`compare-fallback-${slot}`).innerHTML = standalone(egg, 'compare-art');
      $(`rotate-${slot}`).setAttribute('aria-label', `Rotate ${egg.name} with arrow keys`);
      $(`compare-card-${slot}`).innerHTML = `<strong>${massText(egg.bird)}</strong><span>${row.kind === 'study_mean' ? 'Study mean' : `${egg.bird} group`}</span>`;
    });
    const a = byId(state.a);
    const b = byId(state.b);
    const insight = $('compare-insight');
    insight.hidden = a.bird !== b.bird;
    insight.textContent = a.id === b.id ? 'Choose two different eggs.' : 'Both eggs share the same group range.';
    updateCompareModels();
    renderMass(a.bird, b.bird);
  }
  function renderMass(a, b) {
    const chartElement = $('mass-chart');
    const width = Math.max(275, chartElement.clientWidth);
    const height = 320;
    const margin = {left:width < 400 ? 83 : 98, right:18, top:31, bottom:29};
    const rows = [...mass].sort((first, second) => referenceMass(first) - referenceMass(second));
    const start = row => studyMean(row) ? row.mean : row.min;
    const end = row => studyMean(row) ? row.mean : row.max;
    const caption = row => row.label ?? row.bird;
    const color = row => a === b && row.bird === a ? 'var(--mass-shared)' :
      row.bird === a ? 'var(--mass-a)' : row.bird === b ? 'var(--mass-b)' : 'var(--mass-other)';
    document.querySelector('.comparison-legend').classList.toggle('same-group', a === b);
    const svg = d3.select(chartElement).selectAll('svg').data([null]).join('svg')
      .attr('viewBox', `0 0 ${width} ${height}`).attr('role', 'group')
      .attr('aria-label', 'Egg mass in grams. Dots show study averages. Lines show published ranges.');
    svg.selectAll('*').remove();
    const x = d3.scaleLinear().domain([0, 160]).range([margin.left, width - margin.right]);
    const y = d3.scalePoint().domain(rows.map(row => row.bird)).range([margin.top, height - margin.bottom - 18]);
    svg.append('g').attr('class', 'chart-axis').attr('transform', `translate(0,${height - margin.bottom})`)
      .call(d3.axisBottom(x).tickValues([0, 40, 80, 120, 160]).tickSize(4).tickPadding(8));
    const marks = svg.selectAll('.mass-row').data(rows).join('g').attr('class', 'mass-row')
      .attr('role', 'img').attr('tabindex', 0)
      .attr('aria-label', row => `${caption(row)}: ${rangeText(row)} ${studyMean(row) ? 'study mean' : 'group range'}`)
      .attr('transform', row => `translate(0,${y(row.bird)})`);
    marks.append('text').attr('y', 4).attr('class', 'mass-name').text(caption);
    marks.append('line').attr('x1', margin.left).attr('x2', width - margin.right).attr('stroke', 'var(--mass-grid)');
    marks.filter(row => !studyMean(row)).append('line').attr('x1', row => x(start(row)))
      .attr('x2', row => x(end(row))).attr('stroke', color).attr('stroke-width', 4).attr('stroke-linecap', 'round');
    marks.append('circle').attr('cx', row => x(start(row))).attr('r', row => studyMean(row) ? 4.2 : 2.8)
      .attr('stroke', color).attr('stroke-width', 1.4).attr('fill', row => studyMean(row) ? color(row) : 'var(--mass-paper)');
    marks.filter(row => !studyMean(row)).append('circle').attr('cx', row => x(end(row))).attr('r', 2.8)
      .attr('stroke', color).attr('stroke-width', 1.4).attr('fill', 'var(--mass-paper)');
    marks.append('text').attr('class', 'mass-value').attr('fill', color).attr('y', -10)
      .attr('text-anchor', row => x(end(row)) > width - 70 ? 'end' : 'start')
      .attr('x', row => x(end(row)) > width - 70 ? x(end(row)) : x(start(row))).text(rangeText);
    marks.append('rect').attr('width', width).attr('y', -20).attr('height', 39).attr('fill', 'transparent');
    const content = row => `<strong>${caption(row)} · ${rangeText(row)}</strong><small>${studyMean(row) ? 'Study mean per egg' : 'Published group range per egg'}</small>`;
    marks.on('pointerenter', function(event, row) {tooltip(content(row), event, this);})
      .on('pointermove', function(event, row) {tooltip(content(row), event, this);})
      .on('pointerleave', hideTooltip).on('blur', hideTooltip)
      .on('focus', function(event, row) {tooltip(content(row), event, this);})
      .on('click', function(event, row) {tooltip(content(row), event, this);});
  }

  const breedGroupColors = {
    Chicken: '#91543c',
    Duck: '#326e66',
    Quail: '#886025',
    Goose: '#4d6183',
    Parrot: '#65753e',
    Myna: '#645374',
  };
  function openFromTree(id, fromKeyboard) {
    closeSpecimen();
    state.bird = state.color = state.pattern = 'All';
    $('color-filter').value = 'All';
    $('pattern-filter').value = 'All';
    renderAtlas();
    $('atlas').scrollIntoView({block:'start', behavior:'instant'});
    selectEgg(id, fromKeyboard);
  }
  function renderBreeds() {
    window.drawBreedChart($('breed-chart'), {
      eggs,
      groupColors:breedGroupColors,
      selected:state.selected,
      onOpen:openFromTree,
      fillForEgg:egg => illustratedHex(egg,state.color),
      showTooltip:tooltip,
      hideTooltip,
    });
  }

  Object.entries(breedGroupColors).forEach(([bird, color])=>{$('bird-portraits').insertAdjacentHTML('beforeend',`<article class="bird-portrait" style="--group-color:${color}">${window.birdPortrait(bird)}<div><h3>${bird}</h3></div></article>`);});

  Object.values(sources).forEach(s=>{const li=document.createElement('li');li.innerHTML=`<a href="${s.url}" target="_blank" rel="noopener">${s.title}</a><small>${s.publisher}</small>`;$('source-list').append(li);});
  let lastStageWidth=0;
  const layoutObserver=new ResizeObserver(entries=>{
    const width=Math.round(entries[0].contentRect.width);if(width===lastStageWidth)return;lastStageWidth=width;
    renderAtlas();renderBreeds();renderComparison();
  });
  layoutObserver.observe(document.querySelector('.atlas-stage'));
  if (!page.classList.contains('opening-pending') || !playOpening()) {
    page.classList.remove('opening-pending');
    prepareMeadow().then(revealInitialSection);
  } else {
    setTimeout(prepareMeadow, 450);
  }
  openingProgress.stopPreparation();
  renderAtlas();renderComparison();renderBreeds();
  if (!openingActive && initialSection) requestAnimationFrame(() => {
    if (!initialSection) return;
    initialSection.scrollIntoView({behavior:'instant'});
  });
})();
