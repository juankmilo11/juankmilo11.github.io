import {armyPieceIcon} from './army-piece-icon.js';
import {navigateApp} from './app-navigation.js';
import { Chess } from 'chess.js';
import './style.css';
import { moveSound } from './audio-cues.js';
import { appearanceFor, characterInfo, thumbnailUrl, getLoadout } from './appearance.js';
import { initPieceSelector } from './piece-selector.js';
import { tileDetail } from './terrain.js';
import './menu-theme.css';
import './retro-hud.css';
import './fct-green.css';
import {installFctTutorial} from './fct-tutorial.js';
installFctTutorial(document);
import { createAudioSystem } from './audio-system.js';
import { pieceValues } from './piece-values.js';
import { createFloatMotion } from './piece-motion.js';

const game = new Chess();
const board2d = document.querySelector('#board-2d');
const board3dHost = document.querySelector('#board-3d');
const statusEl = document.querySelector('#game-status');
const turnPulse = document.querySelector('#turn-pulse');
const inspectorIcon = document.querySelector('#inspector-icon');
const inspectorName = document.querySelector('#inspector-name');
const pieceInspector = document.querySelector('.piece-inspector');
const promotionDialog = document.querySelector('#promotion-dialog');
const exitConfirmation = document.querySelector('#exit-confirmation');
const aiWorker = new Worker(new URL('./ai-worker.js', import.meta.url), { type: 'module' });
const audioSystem = createAudioSystem();
document.querySelector('.tactics-mode-link')?.addEventListener('click',event=>{
  if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||event.button!==0)return;
  event.preventDefault();if(document.body.classList.contains('is-opening-tactics'))return;
  try { sessionStorage.setItem('fct:tactics:loadout',JSON.stringify(getLoadout())); } catch { /* Cosmetic defaults remain available. */ }
  audioSystem.playSound('sound1');document.body.classList.add('is-opening-tactics');
  const curtain=document.querySelector('#battle-curtain');curtain?.classList.add('is-covering');
  const destination=event.currentTarget.href;setTimeout(()=>navigateApp(destination),matchMedia('(prefers-reduced-motion: reduce)').matches?120:360);
});
window.addEventListener('pageshow',()=>{document.body.classList.remove('is-opening-tactics');document.querySelector('#battle-curtain')?.classList.remove('is-covering','is-revealing');});
function playUiSound(name,gain=1) { audioSystem.playSound(name,gain); }
window.playFctSound = playUiSound;

const pieceNames = { p: 'Peón', r: 'Torre', n: 'Caballo', b: 'Alfil', q: 'Reina', k: 'Rey' };
const pieceGlyphs = {
  w: { p: '♙', r: '♖', n: '♘', b: '♗', q: '♕', k: '♔' },
  b: { p: '♙', r: '♜', n: '♞', b: '♝', q: '♛', k: '♚' },
};

const difficulty = 3;
let selectedSquare = null;
let dragTargets = new Set();
const idleMotionsBySquare = new Map();
const capturedCheers = new Map();
let recentMoveAnimation = null;
let moveAnimationSequence = 0;
let requestedView = '2d';
let thinking = false;
let aiRequestId = 0;
let pendingPromotion = null;
let reviewMoves = [];
let reviewPosition = 0;
let isReviewing = false;
let resumeAiAfterReview = false;
let threeBoard;
let threeBoardPromise;
const appShell = document.querySelector('.app-shell');
const battleCurtain = document.querySelector('#battle-curtain');

function requestAiMove() {
  aiRequestId += 1;
  aiWorker.postMessage({ type: 'choose-move', requestId: aiRequestId, fen: game.fen(), depth: difficulty });
}

function squareName(row, file) {
  return `${String.fromCharCode(97 + file)}${8 - row}`;
}

function idleMotionForSquare(square) {
  if (!idleMotionsBySquare.has(square)) idleMotionsBySquare.set(square, createFloatMotion());
  return idleMotionsBySquare.get(square);
}

function syncFloatPhase(token,motion) {
  token.style.setProperty('--idle-delay',`${-(performance.now()*.001+motion.phase/motion.speed)}s`);
}

function characterClassName(piece) {
  return characterInfo(appearanceFor(piece.type,piece.color)).name.replace(/ · [FM]$/,'');
}

function describePiece(piece) {
  pieceInspector.hidden = !piece;
  if (!piece) {
    inspectorIcon.textContent = '✦';
    inspectorName.textContent = 'Elige una pieza';
    return;
  }
  inspectorIcon.textContent = pieceGlyphs[piece.color][piece.type];
  inspectorName.textContent = `${pieceNames[piece.type]} · ${characterClassName(piece)}`;
}

function render2D() {
  const board = game.board();
  const history = game.history({ verbose: true });
  const selectedPiece = selectedSquare ? game.get(selectedSquare) : null;
  const legalMoves = selectedPiece?.color === game.turn() && !thinking && !game.isGameOver()
    ? game.moves({ square: selectedSquare, verbose: true }) : [];
  const targets = new Set(legalMoves.map((move) => move.to));
  const lastMove = history.at(-1);
  const checkedKing = game.isCheck() ? findKing(game.turn()) : null;
  board2d.innerHTML = '';

  board.forEach((rank, row) => rank.forEach((piece, file) => {
    const square = squareName(row, file);
    const cell = document.createElement('button');
    cell.type = 'button';
    cell.className = `square ${(row + file) % 2 ? 'dark' : 'light'}`;
    cell.classList.add(`terrain-${tileDetail(row,file)}`);
    cell.dataset.square = square;
    cell.setAttribute('role', 'gridcell');
    cell.setAttribute('aria-selected', String(square === selectedSquare));
    cell.setAttribute('aria-label', `${square}${piece ? `, ${pieceNames[piece.type]} ${piece.color === 'w' ? 'blanca' : 'negra'}, clase ${characterClassName(piece)}` : ''}`);
    if (square === selectedSquare) cell.classList.add('selected');
    if (targets.has(square)) cell.classList.add(piece ? 'capture-target' : 'move-target');
    if (lastMove && (square === lastMove.from || square === lastMove.to)) cell.classList.add('last-move');
    if (square === checkedKing) cell.classList.add('in-check');
    if (piece) {
      const token = document.createElement('span');
      token.className = `piece-token ${piece.color === 'w' ? 'piece-white' : 'piece-black'}`;
      const kingPose=piece.type==='k'&&square===checkedKing?(game.isCheckmate()?'defeated':'check'):'standing';
      token.dataset.kingPose=kingPose;
      if(kingPose!=='standing')token.classList.add(`king-${kingPose}`);
      token.style.setProperty('--role-size',piece.type==='k'?'1.12':piece.type==='q'?'1.06':piece.type==='p'?'.92':'1');
      const art = document.createElement('img');
      art.className = 'piece-art'; art.alt = ''; art.draggable = false;
      art.src = thumbnailUrl(appearanceFor(piece.type,piece.color),kingPose);
      token.append(art);
      token.draggable = false;
      token.dataset.from = square;
      token.title = `${pieceNames[piece.type]} · ${characterClassName(piece)}`;
      const idle=idleMotionForSquare(square);
      token.style.setProperty('--idle-duration',`${Math.PI*2/idle.speed}s`);
      token.style.setProperty('--float-rise',`${1.6+idle.height*28}px`);
      syncFloatPhase(token,idle);
      if (requestedView === '2d' && recentMoveAnimation && !recentMoveAnimation.appliedSquares?.has(square) &&
          [recentMoveAnimation.to, recentMoveAnimation.rookTo, recentMoveAnimation.returnCapturedTo].includes(square)) {
        token.classList.add(recentMoveAnimation.reversed ? 'piece-rewind-arrival' : recentMoveAnimation.captured ? 'piece-capture-arrival' : 'piece-move-arrival');
        token.style.setProperty('--move-tilt', `${(Math.random() * 6 - 3).toFixed(1)}deg`);
        token.addEventListener('animationend',()=>{
          token.classList.remove('piece-rewind-arrival','piece-capture-arrival','piece-move-arrival');
          syncFloatPhase(token,idle);
        },{once:true});
        recentMoveAnimation.appliedSquares ??= new Set();
        recentMoveAnimation.appliedSquares.add(square);
        if (recentMoveAnimation.captured) cell.classList.add('capture-impact');
      }
      cell.append(token);
    }
    board2d.append(cell);
  }));

  renderRemainingPieces(board);
  board2d.classList.toggle('board-locked', thinking || game.isGameOver());
  threeBoard?.update(game.board(), {
    selectedSquare,
    targets,
    lastMove,
    lastMoveIndex: history.length - 1,
    checkedKing,
    matedKing: game.isCheckmate()?checkedKing:null,
    animationMove: recentMoveAnimation,
  });
}

function renderRemainingPieces(board) {
  const piecesByColor = { w: [], b: [] };
  const capturedByColor = { w: [], b: [] };
  const materialByColor = { w: 0, b: 0 };
  board.flat().forEach((piece) => {
    if (!piece) return;
    piecesByColor[piece.color].push(piece);
    materialByColor[piece.color] += pieceValues[piece.type];
  });
  game.history({ verbose: true }).forEach((move) => {
    if (move.captured) capturedByColor[move.color === 'w' ? 'b' : 'w'].push(move.captured);
  });
  for (const color of ['b', 'w']) {
    const strip = document.querySelector(`#remaining-${color === 'w' ? 'white' : 'black'}`);
    const icons = strip.querySelector('.remaining-icons');
    const captured = strip.querySelector('.captured-icons');
    const count = strip.querySelector('.remaining-count');
    const pieces = piecesByColor[color].sort((a, b) => 'kqrbnp'.indexOf(a.type) - 'kqrbnp'.indexOf(b.type));
    const advantage = materialByColor[color] - materialByColor[color === 'w' ? 'b' : 'w'];
    count.textContent = advantage > 0 ? `+${advantage}` : String(advantage);
    count.title = advantage === 0 ? 'Material igualado' : `Balance material: ${advantage > 0 ? 'ventaja' : 'desventaja'} de ${Math.abs(advantage)} puntos`;
    strip.setAttribute('aria-label', `${color === 'w' ? 'Blancas' : 'Negras'}: ${count.title}`);
    icons.replaceChildren(...pieces.map((piece) => {
      const icon = document.createElement('span');
      icon.innerHTML = armyPieceIcon(piece.type,color);
      icon.title = `${pieceNames[piece.type]} en juego`;
      return icon;
    }));
    captured.replaceChildren(...capturedByColor[color].map((type,index) => {
      const icon = document.createElement('span');
      icon.innerHTML = armyPieceIcon(type,color);
      icon.title = `${pieceNames[type]} capturada`;
      const key=`${color}-${index}-${type}`;
      if(!capturedCheers.has(key))capturedCheers.set(key,{period:3.2+Math.random()*4.8,phase:Math.random()*8});
      const cheer=capturedCheers.get(key);
      icon.style.setProperty('--cheer-period',`${cheer.period}s`);
      icon.style.setProperty('--cheer-delay',`${-(performance.now()*.001+cheer.phase)}s`);
      return icon;
    }));
  }
}

function findKing(color) {
  const board = game.board();
  for (let row = 0; row < 8; row += 1) {
    for (let file = 0; file < 8; file += 1) {
      const piece = board[row][file];
      if (piece?.type === 'k' && piece.color === color) return squareName(row, file);
    }
  }
  return null;
}

function handleSquare(square) {
  if (!square) { clearBoardSelection(); return; }
  const piece = game.get(square);
  const canMove = !thinking && !isReviewing && !game.isGameOver() && game.turn() === 'w';
  if (selectedSquare && canMove) {
    const moves = game.moves({ square: selectedSquare, verbose: true }).filter((move) => move.to === square);
    if (moves.length) {
      if (moves.some((move) => move.promotion)) {
        pendingPromotion = { from: selectedSquare, to: square };
        promotionDialog.showModal();
      } else {
        commitMove({ from: selectedSquare, to: square });
      }
      return;
    }
  }
  if (piece?.color === 'w' && canMove) {
    if(selectedSquare!==square)playUiSound(moveSound(false),0.34);
    selectedSquare = square;
    describePiece(piece);
  } else if (piece) {
    selectedSquare = square;
    describePiece(piece);
  } else {
    selectedSquare = square;
    describePiece(null);
  }
  renderAll();
}

function clearBoardSelection() {
  if (!selectedSquare && !dragTargets.size) return;
  selectedSquare = null;
  dragTargets.clear();
  describePiece(null);
  renderAll();
}

document.addEventListener('pointerdown',event=>{
  if (!appShell.classList.contains('is-playing')) return;
  if (event.target instanceof Element && !event.target.closest('#board-2d,#board-3d')) clearBoardSelection();
});

function handleDragMove(from, to) {
  if (!from || !to || thinking || isReviewing || game.isGameOver() || game.turn() !== 'w') return false;
  const source = game.get(from);
  if (!source || source.color !== 'w') return false;
  const moves = game.moves({ square: from, verbose: true }).filter((move) => move.to === to);
  if (!moves.length) {
    handleSquare(from);
    return false;
  }
  if (moves.some((move) => move.promotion)) {
    pendingPromotion = { from, to };
    promotionDialog.showModal();
    return 'promotion';
  } else {
    commitMove({ from, to });
  }
  return true;
}

function animateCapturedPiece(square) {
  if (requestedView !== '2d' || board2d.classList.contains('hidden')) return;
  const target = board2d.querySelector(`[data-square="${square}"] .piece-token`);
  if (!target) return;
  const rect = target.getBoundingClientRect();
  const ghost = target.cloneNode(true);
  ghost.classList.remove('piece-move-arrival', 'piece-capture-arrival');
  ghost.classList.add('piece-captured-ghost');
  ghost.removeAttribute('data-from');
  ghost.setAttribute('aria-hidden', 'true');
  ghost.style.left = `${rect.left}px`;
  ghost.style.top = `${rect.top}px`;
  ghost.style.width = `${rect.width}px`;
  ghost.style.height = `${rect.height}px`;
  document.body.append(ghost);
  window.setTimeout(() => ghost.remove(), 460);
}

function movementAnimation(move, reversed = false) {
  const forward = reversed ? { from: move.to, to: move.from } : move;
  const kingSide = move.flags?.includes('k');
  const queenSide = move.flags?.includes('q');
  if (!kingSide && !queenSide) return { ...move, ...(reversed ? { from: move.to, to: move.from } : {}) };
  const rank = move.color === 'w' ? '1' : '8';
  const rookFrom = `${kingSide ? 'h' : 'a'}${rank}`;
  const rookTo = `${kingSide ? 'f' : 'd'}${rank}`;
  return { ...move, ...forward, rookFrom: reversed ? rookTo : rookFrom, rookTo: reversed ? rookFrom : rookTo };
}

function applyMove(move, requestAiAfterMove) {
  if (isReviewing) return false;
  let playedMove;
  try {
    playedMove = game.move(move);
  } catch {
    return false;
  }
  const captured = Boolean(playedMove.captured);
  playUiSound(moveSound(captured));
  const capturedSquare = playedMove.flags.includes('e') ? `${playedMove.to[0]}${playedMove.from[1]}` : playedMove.to;
  if (captured) animateCapturedPiece(capturedSquare);
  const animation = movementAnimation(playedMove);
  selectedSquare = null;
  describePiece(null);
  const animationId = ++moveAnimationSequence;
  recentMoveAnimation = {
    id: animationId,
    ...animation,
    plyIndex: game.history().length - 1,
    captured,
    returnCapturedTo: captured ? capturedSquare : null,
    appliedSquares: new Set(),
  };
  thinking = requestAiAfterMove && !game.isGameOver();
  if (playedMove.promotion || game.isCheckmate()) playUiSound('checkmate');
  else if (game.isCheck()) playUiSound('check');
  renderAll();
  window.setTimeout(() => {
    if (recentMoveAnimation?.id === animationId) recentMoveAnimation = null;
    board2d.querySelector(`[data-square="${playedMove.to}"]`)?.classList.remove('capture-impact');
  }, 620);
  if (thinking) requestAiMove();
  return true;
}

function reviewState() {
  return { index: reviewPosition, total: reviewMoves.length };
}

function beginReview() {
  reviewMoves = game.history({ verbose: true }).map((move) => ({ ...move }));
  reviewPosition = reviewMoves.length;
  return reviewMoves.length;
}

function goToReviewPosition(requestedIndex) {
  const targetIndex = Math.max(0, Math.min(reviewMoves.length, requestedIndex));
  if (targetIndex === reviewPosition) return reviewState();
  thinking = false;
  aiRequestId += 1;
  selectedSquare = null;
  describePiece(null);
  const backwards = targetIndex < reviewPosition;
  let movement;
  const plyIndex = backwards ? reviewPosition - 1 : reviewPosition;
  if (backwards) {
    const move = game.undo();
    if (move) movement = { ...movementAnimation(move, true), reversed: true, returnCapturedTo: move.captured ? (move.flags.includes('e') ? `${move.to[0]}${move.from[1]}` : move.to) : null };
    reviewPosition -= 1;
  } else {
    const move = reviewMoves[reviewPosition];
    const applied = game.move(move.san);
    movement = movementAnimation(applied);
    if (applied.captured) movement.returnCapturedTo = applied.flags.includes('e') ? `${applied.to[0]}${applied.from[1]}` : applied.to;
    reviewPosition += 1;
  }
  if (movement) {
    const animationId = ++moveAnimationSequence;
    recentMoveAnimation = {
      id: animationId,
      ...movement,
      plyIndex,
      captured: Boolean(movement.captured),
      appliedSquares: new Set(),
    };
    renderAll();
    window.setTimeout(() => {
      if (recentMoveAnimation?.id === animationId) recentMoveAnimation = null;
    }, 620);
  }
  if (reviewPosition !== targetIndex) return goToReviewPosition(targetIndex);
  renderStatus();
  return reviewState();
}

window.fctReview = {
  begin: beginReview,
  goTo: goToReviewPosition,
  refresh() {
    if (!isReviewing) reviewMoves = game.history({ verbose: true }).map((move) => ({ ...move }));
    return { total: reviewMoves.length };
  },
  setReviewing(value) {
    const reviewing = Boolean(value);
    if (reviewing === isReviewing) return;
    if (reviewing) {
      resumeAiAfterReview = thinking;
      thinking = false;
      aiRequestId += 1;
      isReviewing = true;
      renderStatus();
      return;
    }
    isReviewing = false;
    if (resumeAiAfterReview && game.turn() === 'b' && !game.isGameOver()) {
      thinking = true;
      requestAiMove();
      renderStatus();
    }
    resumeAiAfterReview = false;
    renderStatus();
  },
  reset() { isReviewing = false; resumeAiAfterReview = false; reviewMoves = []; reviewPosition = 0; },
};

function commitMove(move) {
  applyMove(move, true);
}

function renderStatus() {
  const winner = game.turn() === 'w' ? 'El estratega' : 'Tú';
  if (isReviewing) {
    statusEl.textContent = 'Partida pausada';
  } else if (game.isCheckmate()) {
    statusEl.textContent = `Checkmate · ${winner} gana`;
  } else if (game.isStalemate()) {
    statusEl.textContent = 'Tablas · rey ahogado';
  } else if (game.isDraw()) {
    statusEl.textContent = 'Tablas';
  } else if (thinking) {
    statusEl.textContent = 'Un momento, por favor...';
  } else if (game.isCheck()) {
    statusEl.textContent = 'Check';
  } else {
    statusEl.textContent = game.turn() === 'w' ? 'Tu turno' : 'Turno del estratega';
  }
  turnPulse.classList.toggle('is-thinking', thinking);
  turnPulse.classList.toggle('is-dark-turn', game.turn() === 'b' && !thinking);
}

function renderAll() {
  render2D();
  renderStatus();
}

function paintDragTargets() {
  board2d.querySelectorAll('[data-square]').forEach((cell) => {
    const square = cell.dataset.square;
    cell.classList.remove('move-target', 'capture-target');
    cell.classList.toggle('selected', square === selectedSquare);
    cell.setAttribute('aria-selected', String(square === selectedSquare));
    if (!dragTargets.has(square)) return;
    cell.classList.add(game.get(square) ? 'capture-target' : 'move-target');
  });
}

function highlightDropSquare(square) {
  board2d.querySelectorAll('.drag-over-valid, .drag-over-invalid, .drag-shadow-target').forEach((cell) => {
    cell.classList.remove('drag-over-valid', 'drag-over-invalid', 'drag-shadow-target');
    cell.style.removeProperty('--drag-shadow-image');
  });
  if (!square) return;
  const cell = board2d.querySelector(`[data-square="${square}"]`);
  if (cell) {
    cell.classList.add(dragTargets.has(square) ? 'drag-over-valid' : 'drag-over-invalid');
    const piece = selectedSquare && game.get(selectedSquare);
    if (piece) {
      cell.classList.add('drag-shadow-target');
      cell.style.setProperty('--drag-shadow-image', `url("${thumbnailUrl(appearanceFor(piece.type,piece.color))}")`);
    }
  }
}

async function ensure3DBoard() {
  if (threeBoard) return threeBoard;
  if (!threeBoardPromise) {
    threeBoardPromise = import('./board3d.js').then(({ create3DBoard }) => {
      threeBoard = create3DBoard(board3dHost, handleSquare, handleDragMove,
        (piece) => piece.color === 'w' && !thinking && !isReviewing && !game.isGameOver() && game.turn() === 'w');
      render2D();
      return threeBoard;
    }).catch((error) => {
      document.querySelector('[data-view="3d"]').disabled = true;
      document.querySelector('#reset-camera').disabled = true;
      document.querySelector('#drag-help').textContent = 'Esta sesión del navegador no pudo iniciar WebGL.';
      console.error('No se pudo crear la vista 3D:', error);
      return null;
    });
  }
  return threeBoardPromise;
}

async function setView(view, { playSound = true } = {}) {
  const changed = requestedView !== view;
  requestedView = view;
  if (changed && playSound && appShell.classList.contains('is-playing')) playUiSound('sound1');
  if (view === '3d' && !await ensure3DBoard()) return;
  if (requestedView !== view) return;
  board2d.classList.toggle('hidden', view !== '2d');
  board3dHost.classList.toggle('hidden', view !== '3d');
  document.querySelectorAll('.view-button').forEach((button) => {
    const active = button.dataset.view === view;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  document.querySelector('.board-frame').classList.toggle('is-3d', view === '3d');
  document.querySelector('#drag-help').classList.toggle('visible', view === '3d');
  if (view === '3d') threeBoard?.resize();
}

document.querySelectorAll('.view-button').forEach((button) => button.addEventListener('click', () => setView(button.dataset.view)));
document.querySelector('#reset-camera').addEventListener('click', () => { playUiSound('sound1'); threeBoard?.resetCamera(); });
async function startCombat() {
  window.dispatchEvent(new Event('fct:new-game'));
  battleCurtain.classList.remove('is-revealing');
  battleCurtain.classList.add('is-covering');
  await new Promise((resolve) => window.setTimeout(resolve, 190));
  aiRequestId += 1;
  game.reset();
  selectedSquare = null;
  thinking = false;
  pendingPromotion = null;
  reviewMoves = [];
  reviewPosition = 0;
  isReviewing = false;
  describePiece(null);
  renderAll();
  appShell.classList.add('is-playing');
  document.querySelector('.game-toolbar').append(document.querySelector('.audio-dock'));
  await setView('3d', { playSound: false });
  threeBoard?.playIntro();
  window.requestAnimationFrame(() => {
    battleCurtain.classList.remove('is-covering');
    battleCurtain.classList.add('is-revealing');
    window.setTimeout(() => battleCurtain.classList.remove('is-revealing'), 1400);
  });
}

document.querySelector('#new-game').addEventListener('click', startCombat);
document.querySelector('#new-game').addEventListener('click', () => playUiSound('sound1'));
document.querySelector('#return-to-menu').addEventListener('click', () => { playUiSound('sound1'); exitConfirmation.showModal(); });
exitConfirmation.querySelector('[value="exit"]').addEventListener('click', () => playUiSound('sound1'));
exitConfirmation.addEventListener('close', () => {
  if (exitConfirmation.returnValue !== 'exit') return;
  aiRequestId += 1;
  thinking = false;
  threeBoard?.cancelIntro();
  appShell.classList.remove('is-playing');
  appShell.append(document.querySelector('.audio-dock'));
});
let boardPointerDrag = null;
let swallowBoardClick = false;
board2d.addEventListener('click', (event) => {
  if (swallowBoardClick) {
    swallowBoardClick = false;
    event.preventDefault();
    return;
  }
  const cell = event.target.closest('[data-square]');
  if (cell) handleSquare(cell.dataset.square);
});
board2d.addEventListener('pointerdown', (event) => {
  if (event.button !== 0 || event.isPrimary === false || thinking || isReviewing || game.isGameOver() || game.turn() !== 'w') return;
  const token = event.target.closest('[data-from]');
  if (!token) return;
  const from = token.dataset.from;
  const piece = game.get(from);
  if (!piece || piece.color !== 'w') return;
  playUiSound(moveSound(false),0.34);

  event.preventDefault();
  boardPointerDrag = {
    pointerId: event.pointerId,
    from,
    startX: event.clientX,
    startY: event.clientY,
    moved: false,
  };
  board2d.setPointerCapture(event.pointerId);
  selectedSquare = from;
  describePiece(piece);
  dragTargets = new Set(game.moves({ square: from, verbose: true }).map((move) => move.to));
  paintDragTargets();
});
board2d.addEventListener('pointermove', (event) => {
  const drag = boardPointerDrag;
  if (!drag || event.pointerId !== drag.pointerId) return;
  if (Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) < 7) return;
  drag.moved = true;
  if (!drag.ghost) {
    drag.ghost = document.createElement('img');
    drag.ghost.className = 'piece-drag-image'; drag.ghost.alt = '';
    const piece = game.get(drag.from);
    drag.ghost.src = thumbnailUrl(appearanceFor(piece.type,piece.color));
    const cell = board2d.querySelector(`[data-square="${drag.from}"]`);
    drag.ghost.style.width = `${cell.clientWidth * 0.86}px`;
    drag.ghost.style.height = `${cell.clientHeight * 0.86}px`;
    document.body.append(drag.ghost);
  }
  drag.ghost.style.left = `${event.clientX}px`;
  drag.ghost.style.top = `${event.clientY}px`;
  const cell = document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-square]');
  highlightDropSquare(cell && board2d.contains(cell) ? cell.dataset.square : null);
});
board2d.addEventListener('pointerup', (event) => {
  const drag = boardPointerDrag;
  if (!drag || event.pointerId !== drag.pointerId) return;
  drag.ghost?.remove();
  boardPointerDrag = null;
  const cell = document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-square]');
  const destination = cell && board2d.contains(cell) ? cell.dataset.square : null;
  highlightDropSquare(null);
  dragTargets.clear();
  swallowBoardClick = true;
  window.setTimeout(() => { swallowBoardClick = false; }, 0);

  if (drag.moved && destination) handleDragMove(drag.from, destination);
  else handleSquare(drag.from);
});
board2d.addEventListener('pointercancel', () => {
  if (!boardPointerDrag) return;
  boardPointerDrag.ghost?.remove();
  boardPointerDrag = null;
  highlightDropSquare(null);
  dragTargets.clear();
  renderAll();
});

promotionDialog.addEventListener('close', () => {
  const promotion = promotionDialog.returnValue;
  if (pendingPromotion && ['q', 'r', 'b', 'n'].includes(promotion)) {
    const move = { ...pendingPromotion, promotion };
    pendingPromotion = null;
    applyMove(move, true);
  }
  pendingPromotion = null;
});

aiWorker.onmessage = ({ data }) => {
  if (data?.type !== 'move' || !data.move || data.requestId !== aiRequestId || !appShell.classList.contains('is-playing')) return;
  const applied = applyMove({
    from: data.move.slice(0, 2),
    to: data.move.slice(2, 4),
    promotion: data.move[4] || 'q',
  }, false);
  if (!applied) {
    thinking = false;
    renderAll();
    console.error('La IA devolvió un movimiento inválido:', data.move);
  }
};

aiWorker.onerror = (error) => {
  thinking = false;
  statusEl.textContent = 'No se pudo iniciar la IA';
  console.error(error);
};

window.addEventListener('resize', () => threeBoard?.resize());
initPieceSelector({ playSound: playUiSound, onApply: () => { describePiece(null); renderAll(); } });
document.querySelectorAll('#promotion-dialog button, #exit-confirmation [value="cancel"]').forEach(button => {
  button.addEventListener('click', () => playUiSound('sound1'));
});
describePiece(null);
renderAll();
