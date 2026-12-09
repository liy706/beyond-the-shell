window.birdPortrait = function birdPortrait(bird, cls = '') {
  const positions = {Chicken:[0,0], Duck:[50,0], Quail:[100,0], Goose:[0,100], Parrot:[50,100], Myna:[100,100]};
  const names = {Chicken:'domestic hen', Duck:'Indian Runner duck', Quail:'Japanese quail', Goose:'Chinese goose', Parrot:'budgerigar', Myna:'crested myna'};
  const [x,y] = positions[bird] ?? positions.Chicken;
  return `<span class="bird-art ${cls}" role="img" aria-label="Illustration of a ${names[bird]}" style="--bird-x:${x}%;--bird-y:${y}%"></span>`;
};
