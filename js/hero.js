(function(){
  var canvas = document.getElementById('hud');
  if(!canvas) return;
  var ctx = canvas.getContext('2d');
  var killfeed = document.getElementById('killfeed');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var W, H, DPR;

  function size(){
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    var rect = canvas.parentElement.getBoundingClientRect();
    W = rect.width; H = rect.height;
    canvas.width = W * DPR; canvas.height = H * DPR;
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    ctx.setTransform(DPR,0,0,DPR,0,0);
  }
  window.addEventListener('resize', size);
  size();

  var gridOffset = 0;

  function drawGrid(){
    var horizon = H * 0.58;
    ctx.save();
    ctx.strokeStyle = 'rgba(25,227,255,0.09)';
    ctx.lineWidth = 1;
    for (var i=0; i<14; i++){
      var p = (i/14 + (gridOffset % (1/14))) % 1;
      var y = horizon + Math.pow(p,2.2) * (H - horizon);
      ctx.beginPath();
      ctx.moveTo(0,y); ctx.lineTo(W,y);
      ctx.globalAlpha = 0.15 + p*0.5;
      ctx.stroke();
    }
    ctx.globalAlpha = 0.12;
    var cx = W*0.5;
    for (var j=-6;j<=6;j++){
      ctx.beginPath();
      ctx.moveTo(cx + j*(W*0.09), H);
      ctx.lineTo(cx + j*8, horizon);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawHuman(x, y, scale, color){
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(scale, scale);
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(0,-46,9,0,Math.PI*2); ctx.fill();
    ctx.fillRect(-7,-36,14,34);
    ctx.fillRect(-11,-2,7,30);
    ctx.fillRect(4,-2,7,30);
    ctx.restore();
  }

  function drawWallAndESP(){
    var wx = W*0.14, wy = H*0.34, ww = W*0.16, wh = H*0.4;
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.035)';
    ctx.fillRect(wx, wy, ww, wh);
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.strokeRect(wx, wy, ww, wh);

    var sx = wx + ww*0.5, sy = wy + wh*0.62;
    ctx.globalAlpha = 0.28;
    drawHuman(sx, sy, 0.8, '#ffffff');
    ctx.globalAlpha = 1;

    var boxW = ww*0.42, boxH = wh*0.56;
    var bx = sx - boxW/2, by = sy - boxH*0.82;
    ctx.strokeStyle = '#19e3ff';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4,3]);
    ctx.strokeRect(bx, by, boxW, boxH);
    ctx.setLineDash([]);
    ctx.fillStyle = '#19e3ff';
    ctx.font = '600 10px JetBrains Mono, monospace';
    ctx.fillText('ESP · 14m', bx, by - 6);
    ctx.restore();
  }

  var targetPhase = 0;
  var lockCycle = 0;
  var cursor = {x:0,y:0};

  function drawTargetAndCrosshair(time, dt){
    var baseX = W*0.62, baseY = H*0.56;
    targetPhase += dt*0.0006;
    var tx = baseX + Math.sin(targetPhase)*W*0.08;
    var ty = baseY + Math.sin(targetPhase*1.7)*8;

    drawHuman(tx, ty, 1.05, 'rgba(255,255,255,0.82)');

    lockCycle += dt;
    var cyclePos = (lockCycle % 4200) / 4200;
    var locked = cyclePos > 0.78;

    var wobbleX = tx + Math.sin(time*0.0021)*26 + Math.cos(time*0.0013)*10;
    var wobbleY = ty - 30 + Math.cos(time*0.0017)*14;

    if (locked){
      cursor.x += (tx - cursor.x) * 0.55;
      cursor.y += (ty - 30 - cursor.y) * 0.55;
    } else {
      cursor.x += (wobbleX - cursor.x) * 0.12;
      cursor.y += (wobbleY - cursor.y) * 0.12;
    }

    ctx.save();
    var ringColor = locked ? '#ff3b54' : 'rgba(255,255,255,0.75)';
    ctx.strokeStyle = ringColor;
    ctx.lineWidth = locked ? 2 : 1.3;
    ctx.beginPath();
    ctx.arc(cursor.x, cursor.y, locked ? 16 : 20, 0, Math.PI*2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cursor.x-26,cursor.y); ctx.lineTo(cursor.x-10,cursor.y);
    ctx.moveTo(cursor.x+10,cursor.y); ctx.lineTo(cursor.x+26,cursor.y);
    ctx.moveTo(cursor.x,cursor.y-26); ctx.lineTo(cursor.x,cursor.y-10);
    ctx.moveTo(cursor.x,cursor.y+10); ctx.lineTo(cursor.x,cursor.y+26);
    ctx.stroke();

    if (locked){
      ctx.globalAlpha = Math.min(1, (cyclePos-0.78)/0.06);
      ctx.fillStyle = '#ff3b54';
      ctx.font = '700 11px JetBrains Mono, monospace';
      ctx.fillText('AUTO-LOCK', cursor.x + 30, cursor.y - 18);
    }
    ctx.restore();
  }

  function frame(now){
    ctx.clearRect(0,0,W,H);
    gridOffset = now * 0.00004;
    drawGrid();
    drawWallAndESP();
    drawTargetAndCrosshair(now, reduced ? 0 : 16);
    if (!reduced) requestAnimationFrame(frame);
  }

  if (reduced){ frame(0); } else { requestAnimationFrame(frame); }

  var entries = [
    ['SHADOWFX','eliminated','rook_09'],
    ['rook_09','eliminated','tango.ttv', true],
    ['nullptr','clutched 1v3','—'],
    ['tango.ttv','banned mid-match','anti-cheat'],
    ['vee','eliminated','SHADOWFX', true],
    ['peregrine','headshot','nullptr'],
    ['SHADOWFX','flagged','review queue', true]
  ];
  var ei = 0;
  function pushRow(){
    if (!killfeed) return;
    var e = entries[ei % entries.length];
    ei++;
    var row = document.createElement('div');
    row.className = 'row';
    var cheatTag = e[3] ? ' <span class="flag">[SUSPECT]</span>' : '';
    row.innerHTML = '<b>'+e[0]+'</b> ' + e[1] + ' <b>'+e[2]+'</b>' + cheatTag;
    killfeed.appendChild(row);
    while (killfeed.children.length > 6){ killfeed.removeChild(killfeed.firstChild); }
  }
  pushRow();
  if (!reduced){ setInterval(pushRow, 2600); }
})();
