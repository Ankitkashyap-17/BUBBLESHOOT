let showManual = false;
let gameState = 'menu';
let transitionStart = 0;
let titleTransitioning = false;
const TRANSITION_DURATION = 450;

const startButtonRect = { x:0, y:0, w:340, h:76 };
const manualButtonRect = { x:0, y:0, w:340, h:76 };
const exitButtonRect = { x:0, y:0, w:340, h:76 };

let showExitModal = false;
let exitModalOpenTime = 0;
const MODAL_ANIM_DURATION = 320;
const yesButtonRect = { x:0, y:0, w:160, h:64 };
const noButtonRect = { x:0, y:0, w:160, h:64 };

function hitTest(rect, x, y){
  return x >= rect.x && x <= rect.x+rect.w && y >= rect.y && y <= rect.y+rect.h;
}

function onStartButtonClick(){
  if(titleTransitioning) return;
  titleTransitioning = true;
  transitionStart = performance.now();
}

function onExitButtonClick(){
  if(titleTransitioning) return;
  showExitModal = true;
  exitModalOpenTime = performance.now();
}

function onExitYesClick(){
  if(typeof exitGame === 'function'){
    exitGame();
  } else {
    window.close();
  }
}

function onExitNoClick(){
  showExitModal = false;
}

function handleMenuClick(x, y){
  if(titleTransitioning) return;

  if(showExitModal){
    if(hitTest(yesButtonRect, x, y)){
      onExitYesClick();
    } else if(hitTest(noButtonRect, x, y)){
      onExitNoClick();
    }
    return;
  }

  if(hitTest(startButtonRect, x, y)){
    onStartButtonClick();
  } else if(hitTest(manualButtonRect, x, y)){
    showManual = !showManual;
  } else if(hitTest(exitButtonRect, x, y)){
    onExitButtonClick();
  }
}

function drawStartTransition(ctx, W, H){
  const elapsed = performance.now() - transitionStart;
  const t = Math.min(elapsed / TRANSITION_DURATION, 1);

  const cx = startButtonRect.x + startButtonRect.w/2;
  const cy = startButtonRect.y + startButtonRect.h/2;
  const maxRadius = Math.hypot(W, H);
  const radius = maxRadius * (t*t*(3 - 2*t));

  const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
  grad.addColorStop(0, 'rgba(0,0,0,1)');
  grad.addColorStop(0.5, 'rgba(0,0,0,0.85)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  if(t >= 1){
    titleTransitioning = false;
    if(typeof startGame === 'function') startGame();
  }
}
function drawGameTitle(ctx, W, lineY, pulse, FONT){
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.translate(W/2, lineY);
  ctx.scale(1 + pulse*0.02, 1 + pulse*0.02);
  ctx.font = `bold 52px ${FONT}`;

  ctx.shadowColor = '#ff2e88';
  ctx.shadowBlur = 50 + pulse*24;
  ctx.fillStyle = '#ff2e88';
  ctx.fillText('BUBBLE SHOOT', 0, 0);

  ctx.shadowColor = '#6ef3ff';
  ctx.shadowBlur = 22;
  ctx.fillStyle = '#fff';
  ctx.fillText('BUBBLE SHOOT', 0, 0);
  ctx.restore();
}

function drawMenuButton(ctx, rect, label, color, hovered, FONT, pulse){
  ctx.save();
  const scale = hovered ? 1 + pulse*0.05 : 1;
  const cx = rect.x + rect.w/2;
  const cy = rect.y + rect.h/2;
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.translate(-cx, -cy);

  const glow = hovered ? 28 + pulse*28 : 24;
  ctx.lineWidth = 4;
  ctx.strokeStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = glow;
  ctx.fillStyle = hovered ? color : 'rgba(255,255,255,0.04)';
  ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
  ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);

  ctx.font = `bold 26px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowBlur = hovered ? 4 : 14;
  ctx.shadowColor = hovered ? 'transparent' : color;
  ctx.fillStyle = hovered ? '#08060f' : color;
  ctx.fillText(label, rect.x + rect.w/2, rect.y + rect.h/2 + 1);
  ctx.restore();
}


function drawExitModal(ctx, W, H, FONT, mouse, MENU_RED, MENU_GREEN, pulse){
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.75)';
  ctx.fillRect(0, 0, W, H);
  ctx.restore();

  const modalW = 560, modalH = 300;
  const modalX = W/2 - modalW/2;
  const modalY = H/2 - modalH/2;

  const elapsed = performance.now() - exitModalOpenTime;
  const rawT = Math.min(elapsed / MODAL_ANIM_DURATION, 1);
  const c1 = 1.70158, c3 = c1 + 1;
  const eased = 1 + c3 * Math.pow(rawT - 1, 3) + c1 * Math.pow(rawT - 1, 2);
  const scale = Math.max(0.001, eased);

  ctx.save();
  ctx.translate(W/2, H/2);
  ctx.scale(scale, scale);
  ctx.translate(-W/2, -H/2);

  ctx.lineWidth = 3;
  ctx.strokeStyle = '#6ef3ff';
  ctx.shadowColor = '#6ef3ff';
  ctx.shadowBlur = 24;
  ctx.fillStyle = 'rgba(10,8,20,0.95)';
  ctx.fillRect(modalX, modalY, modalW, modalH);
  ctx.strokeRect(modalX, modalY, modalW, modalH);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `bold 28px ${FONT}`;
  ctx.fillStyle = '#fff';
  ctx.shadowBlur = 10;
  ctx.fillText('DO YOU WANT TO EXIT', W/2, modalY + 95);
  ctx.fillText('THE GAME?', W/2, modalY + 140);

  const btnGap = 30;
  yesButtonRect.x = W/2 - yesButtonRect.w - btnGap/2;
  yesButtonRect.y = modalY + modalH - 110;
  noButtonRect.x = W/2 + btnGap/2;
  noButtonRect.y = modalY + modalH - 110;

  drawMenuButton(ctx, yesButtonRect, 'YES', MENU_GREEN, hitTest(yesButtonRect, mouse.x, mouse.y), FONT, pulse);
  drawMenuButton(ctx, noButtonRect, 'NO', MENU_RED, hitTest(noButtonRect, mouse.x, mouse.y), FONT, pulse);

  ctx.restore();
}

function drawStartScreen(ctx, W, H, FONT, mouse, drawMenuBackdrop, MENU_BLUE, MENU_RED, MENU_GREEN){
  if(titleTransitioning){
    drawMenuBackdrop();
    drawStartTransition(ctx, W, H);
    return;
  }

  drawMenuBackdrop();

  const t = performance.now() / 1000;
  const pulse = 0.5 + Math.sin(t * 2) * 0.5;

  const lineY = H*0.30;
  const lineW = 260 + pulse*40;

  ctx.save();
  const grad = ctx.createLinearGradient(W/2 - lineW, lineY, W/2 + lineW, lineY);
  grad.addColorStop(0, 'rgba(255,46,136,0)');
  grad.addColorStop(0.5, '#6ef3ff');
  grad.addColorStop(1, 'rgba(255,46,136,0)');
  ctx.strokeStyle = grad;
  ctx.lineWidth = 2;
  ctx.shadowColor = '#6ef3ff';
  ctx.shadowBlur = 20;
  ctx.beginPath();
  ctx.moveTo(W/2 - lineW, lineY - 56);
  ctx.lineTo(W/2 + lineW, lineY - 56);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(W/2 - lineW, lineY + 50);
  ctx.lineTo(W/2 + lineW, lineY + 50);
  ctx.stroke();
  ctx.restore();

  drawGameTitle(ctx, W, lineY, pulse, FONT);

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `bold 22px ${FONT}`;
  ctx.fillStyle = '#08d9d6';
  ctx.shadowColor = '#08d9d6';
  ctx.shadowBlur = 16 + pulse*8;
  ctx.fillText('\u2014 VIDEOGAME 2026 \u2014', W/2, lineY + 95);
  ctx.restore();

  if(showManual){
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `16px ${FONT}`;
    ctx.fillStyle = '#a79eea';
    ctx.shadowColor = 'rgba(110,243,255,0.4)';
    ctx.shadowBlur = 6;
    const lines = [
      'Move the white ball',
      'with the arrow keys \u25c0 \u25b2 \u25bc \u25b6',
      'Hold SPACE to shoot',
      'Destroy the colored balls'
    ];
    lines.forEach((line, i) => {
      ctx.fillText(line, W/2, H*0.46 + i*30);
    });
    ctx.restore();
  }

  const btnGap = 20;
  startButtonRect.x = W/2 - startButtonRect.w/2;
  startButtonRect.y = H*0.62;
  manualButtonRect.x = W/2 - manualButtonRect.w/2;
  manualButtonRect.y = startButtonRect.y + startButtonRect.h + btnGap;
  exitButtonRect.x = W/2 - exitButtonRect.w/2;
  exitButtonRect.y = manualButtonRect.y + manualButtonRect.h + btnGap;

const bgHover = !showExitModal; 
drawMenuButton(ctx, startButtonRect, 'START', MENU_BLUE, bgHover && hitTest(startButtonRect, mouse.x, mouse.y), FONT, pulse);
drawMenuButton(ctx, manualButtonRect, 'MANUAL', MENU_GREEN, bgHover && hitTest(manualButtonRect, mouse.x, mouse.y), FONT, pulse);
drawMenuButton(ctx, exitButtonRect, 'EXIT', MENU_RED, bgHover && hitTest(exitButtonRect, mouse.x, mouse.y), FONT, pulse);

  if(showExitModal){
    drawExitModal(ctx, W, H, FONT, mouse, MENU_RED, MENU_GREEN, pulse);
  }
}