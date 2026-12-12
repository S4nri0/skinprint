// D clears

let handPose, video, hands = [];
let trailLayer, displayLayer;
let lastPoint = null;

let bgImg, bodyImg, overlayImg;
let brushes = []; 

let currentMode = "freehand"; // "freehand", "animal", or "random"
let currentBrush = 0;
const W = 399, H = 549;

let colorPicker;

async function setup() {
  createCanvas(W * 2, H);

  video = createCapture(VIDEO);
  video.size(W, H);
  video.hide();

  // Layer for drawing the tattoo
  trailLayer = createGraphics(W, H);
  trailLayer.clear();
  trailLayer.imageMode(CENTER);

  // Layer for masking the tattoo to the body
  displayLayer = createGraphics(W, H);

  // Load images
  bgImg      = await loadImage("bg.png");      
  bodyImg    = await loadImage("body.png");    
  overlayImg = await loadImage("teeth.png"); 

  brushes = [
    await loadImage("leopard.png"),
    await loadImage("cheetah.png"),
    await loadImage("jaguar.png"),
    await loadImage("snake.png")
  ];

  handPose = await ml5.handPose();
  handPose.detectStart(video, gotHands);

  setupUI();
}

function setupUI() {
  // Place UI on the right side (camera side)
  let ui = createDiv('');
  ui.position(W + 10, 10);
  ui.style('background', 'rgba(255, 255, 255, 0.8)');
  ui.style('padding', '10px');
  ui.style('border-radius', '8px');
  ui.style('display', 'flex');
  ui.style('flex-direction', 'column');
  ui.style('gap', '5px');

  // Freehand Button & Color Picker
  createButton('Freehand').parent(ui).mousePressed(() => currentMode = "freehand");
  colorPicker = createColorPicker('#ff0000').parent(ui);

  // Animal Buttons
  let label = createDiv('Animal Prints:').parent(ui);
  label.style('font-family', 'sans-serif').style('font-size', '12px').style('margin-top', '10px');

  const names = ['Leopard', 'Cheetah', 'Jaguar', 'Snake'];
  names.forEach((name, i) => {
    createButton(name).parent(ui).mousePressed(() => {
      currentMode = "animal";
      currentBrush = i;
    });
  });

  // Randomize Button
  createButton('Randomize').parent(ui).style('margin-top', '10px').mousePressed(() => {
    currentMode = "random";
  });
}

function gotHands(results) {
  hands = results;
}

function draw() {
  // 1. Background & Body
  image(bgImg, 0, 0, W, H);
  image(bodyImg, 0, 0, W, H);

  // 2. Draw the tattoo (no fading now!)
  drawTattoo();

  // 3. Masking: Crop the trail to only show where the bodyImg is opaque
  displayLayer.clear();
  displayLayer.image(trailLayer, 0, 0); 
  displayLayer.drawingContext.globalCompositeOperation = 'destination-in';
  displayLayer.image(bodyImg, 0, 0, W, H); 
  displayLayer.drawingContext.globalCompositeOperation = 'source-over';

  // 4. Draw Masked Tattoo & Overlay
  image(displayLayer, 0, 0);
  image(overlayImg, 0, 0, W, H);

  // 5. Camera Feed
  image(video, W, 0);
  drawFingertip();
}

function drawTattoo() {
  // If no hand is detected, reset lastPoint so the line breaks cleanly
  if (hands.length === 0 || !hands[0].keypoints[8]) {
    lastPoint = null;
    return;
  }

  const tip = hands[0].keypoints[8];

  if (!lastPoint) {
    lastPoint = { x: tip.x, y: tip.y };
    return;
  }

  const speed = dist(tip.x, tip.y, lastPoint.x, lastPoint.y);
  
  // --- FREEHAND MODE ---
  if (currentMode === "freehand") {
    trailLayer.stroke(colorPicker.color());
    trailLayer.strokeWeight(10);
    trailLayer.strokeCap(ROUND);
    trailLayer.line(lastPoint.x, lastPoint.y, tip.x, tip.y);
    lastPoint = { x: tip.x, y: tip.y };
    return; 
  }

  // --- STAMP MODES (Animal / Random) ---
  const minStep = 15; 
  if (speed < minStep) return;

  // Choose brush (specific or random)
  let brushIndex = currentMode === "random" ? floor(random(brushes.length)) : currentBrush;
  
  // Speed controls stamp size
  const size = map(constrain(speed, 0, 40), 0, 40, 60, 30); 
  const rot = random(TWO_PI);

  trailLayer.push();
  trailLayer.translate(tip.x, tip.y);
  trailLayer.rotate(rot);
  trailLayer.tint(0, 0, 0, 200); // Tint stamps black for ink effect
  trailLayer.image(brushes[brushIndex], 0, 0, size, size);
  trailLayer.pop();
  trailLayer.noTint(); // Reset tint

  lastPoint = { x: tip.x, y: tip.y };
}

function drawFingertip() {
  if (hands.length === 0 || !hands[0].keypoints[8]) return;
  const tip = hands[0].keypoints[8];

  imageMode(CENTER);
  
  // Preview on fingertip
  if (currentMode === "freehand") {
    noStroke();
    fill(colorPicker.color());
    circle(tip.x, tip.y, 20);
    circle(tip.x + W, tip.y, 20);
  } else {
    let brushIndex = currentMode === "random" ? floor(random(brushes.length)) : currentBrush;
    tint(0, 0, 0, 150); 
    image(brushes[brushIndex], tip.x, tip.y, 40, 40);
    image(brushes[brushIndex], tip.x + W, tip.y, 40, 40);
    noTint();
  }
  
  imageMode(CORNER);
}

function keyPressed() {
  if (key === "d" || key === "D") {
    trailLayer.clear();
    lastPoint = null;
  }
}