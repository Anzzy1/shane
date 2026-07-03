    // ---------- Petals ----------
    const petalContainer = document.getElementById('petals');
    const PETAL_COUNT = 16;
    for(let i=0;i<PETAL_COUNT;i++){
        const p = document.createElement('div');
        p.className='petal';
        const left = Math.random()*100;
        const duration = 12 + Math.random()*10;
        const delay = Math.random()*14;
        const drift = (Math.random()*80-40)+'px';
        const scale = 0.6 + Math.random()*0.9;
        p.style.left = left+'vw';
        p.style.animationDuration = duration+'s';
        p.style.animationDelay = delay+'s';
        p.style.setProperty('--drift', drift);
        p.style.transform = `scale(${scale})`;
        p.style.background = Math.random()>0.5
        ? 'linear-gradient(160deg, #E7A8A0, #F7DFDA)'
        : 'linear-gradient(160deg, #CBB7E6, #F7DFDA)';
        petalContainer.appendChild(p);
    }

    // ---------- Live counter since July 6, 2024 ----------
    const START = new Date(2024,6,6,0,0,0); // July is month index 6
    function updateCounter(){
        const now = new Date();
        let years = now.getFullYear() - START.getFullYear();
        let months = now.getMonth() - START.getMonth();
        let days = now.getDate() - START.getDate();
        if(days < 0){
        months -= 1;
        const prevMonth = new Date(now.getFullYear(), now.getMonth(), 0);
        days += prevMonth.getDate();
        }
        if(months < 0){
        years -= 1;
        months += 12;
        }
        document.getElementById('c-years').textContent = years;
        document.getElementById('c-months').textContent = months;
        document.getElementById('c-days').textContent = days;
    }
    updateCounter();
    setInterval(updateCounter, 60*1000);

    // ---------- Scroll reveal for milestones & cards ----------
    // ---------- Scroll reveal for milestones & cards ----------
    const revealEls = document.querySelectorAll('.milestone, .reason-card');
    const io = new IntersectionObserver((entries)=>{
        entries.forEach(entry=>{
        if(entry.isIntersecting){
            entry.target.classList.add('in-view');
        }
        });
    }, {threshold:0.3});
    revealEls.forEach(el=>io.observe(el));

    // ---------- Vine grows with scroll through timeline ----------
    const vinePath = document.getElementById('vinePath');
    const timeline = document.getElementById('timeline');
    const vineSvg = document.getElementById('vineSvg');

    function sizeVine(){
        const h = timeline.offsetHeight;
        vineSvg.setAttribute('viewBox', `0 0 2 ${h}`);
        vinePath.setAttribute('d', `M1,0 L1,${h}`);
    }
    sizeVine();
    window.addEventListener('resize', sizeVine);

    function updateVine(){
        const rect = timeline.getBoundingClientRect();
        const vh = window.innerHeight;
        const total = rect.height;
        let progress = (vh*0.75 - rect.top) / total;
        progress = Math.max(0, Math.min(1, progress));
        vinePath.style.strokeDashoffset = String(1 - progress);
    }
    window.addEventListener('scroll', updateVine);
    window.addEventListener('resize', updateVine);
    updateVine();

    // ---------- Envelope open ----------
    const envelope = document.getElementById('envelope');
    const sealBtn = document.getElementById('sealBtn');
    sealBtn.addEventListener('click', ()=>{
        envelope.classList.add('open');
    });

    // ---------- Generative looping romantic music (Web Audio, no external files) ----------
    const Music = {
        ctx:null, master:null, filter:null, playing:false, muted:false, loopHandle:null,
        loopLen:16,
        init(){
        if(this.ctx) return;
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.0001;
        this.filter = this.ctx.createBiquadFilter();
        this.filter.type='lowpass';
        this.filter.frequency.value=2000;
        this.master.connect(this.filter).connect(this.ctx.destination);
        },
        note(freq, t, dur, gainVal, type){
        const osc = this.ctx.createOscillator();
        osc.type = type;
        osc.frequency.value = freq;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(gainVal, t + 0.5);
        g.gain.linearRampToValueAtTime(0, t + dur);
        osc.connect(g).connect(this.master);
        osc.start(t);
        osc.stop(t + dur + 0.1);
        },
        scheduleLoop(startTime){
        const chordDur = this.loopLen / 4;
        const chords = [
            { pad:[261.63,329.63,392.00,493.88], mel:[523.25,659.25,783.99,987.77] }, // Cmaj7
            { pad:[220.00,261.63,329.63,392.00], mel:[440.00,523.25,659.25,783.99] }, // Am7
            { pad:[174.61,220.00,261.63,329.63], mel:[349.23,440.00,523.25,659.25] }, // Fmaj7
            { pad:[196.00,246.94,293.66,392.00], mel:[392.00,493.88,587.33,783.99] }  // G
        ];
        chords.forEach((chord,i)=>{
            const t0 = startTime + i*chordDur;
            chord.pad.forEach(f => this.note(f, t0, chordDur*0.98, 0.04, 'sine'));
            chord.mel.forEach((f,j) => this.note(f, t0 + j*(chordDur/4), (chordDur/4)*0.9, 0.075, 'triangle'));
        });
        },
        start(){
        this.init();
        if(this.ctx.state === 'suspended') this.ctx.resume();
        if(this.playing) return;
        this.playing = true;
        this.master.gain.cancelScheduledValues(this.ctx.currentTime);
        this.master.gain.linearRampToValueAtTime(this.muted ? 0.0001 : 0.22, this.ctx.currentTime + 2.5);
        const runLoop = () => {
            this.scheduleLoop(this.ctx.currentTime + 0.05);
        };
        runLoop();
        this.loopHandle = setInterval(runLoop, this.loopLen * 1000);
        },
        toggleMute(){
        if(!this.ctx) return;
        this.muted = !this.muted;
        const now = this.ctx.currentTime;
        this.master.gain.cancelScheduledValues(now);
        this.master.gain.linearRampToValueAtTime(this.muted ? 0.0001 : 0.22, now + 0.6);
        return this.muted;
        }
    };

    const musicToggle = document.getElementById('musicToggle');
    musicToggle.addEventListener('click', ()=>{
        const muted = Music.toggleMute();
        musicToggle.classList.toggle('muted', muted);
        musicToggle.textContent = muted ? '♪̶' : '♪';
    });

    // ---------- Entrance gate ----------
    document.documentElement.classList.add('locked');
    const gate = document.getElementById('gate');
    const enterBtn = document.getElementById('enterBtn');
    enterBtn.addEventListener('click', ()=>{
        Music.start();
        gate.classList.add('hidden');
        document.documentElement.classList.remove('locked');
        musicToggle.classList.add('show');
        setTimeout(()=>{ gate.style.display='none'; }, 950);
    });

    // ---------- Heart click bursts ----------
    document.addEventListener('click', (e)=>{
        if(gate && !gate.classList.contains('hidden')) return; // don't burst on gate itself
        for(let i=0;i<4;i++){
        const h = document.createElement('div');
        h.className='heart-burst';
        h.textContent = Math.random()>0.5 ? '♥' : '♡';
        h.style.left = e.clientX+'px';
        h.style.top = e.clientY+'px';
        h.style.setProperty('--bx', (Math.random()*70-35)+'px');
        h.style.animationDelay = (i*0.05)+'s';
        h.style.fontSize = (12+Math.random()*10)+'px';
        document.body.appendChild(h);
        setTimeout(()=>h.remove(), 1100);
        }
    });

    // ---------- Flirty line generator ----------
    const rizzLines = [
        "If losing my heart to you was a crime, I'd confess immediately.",
        "You must be my Wi-Fi, because I feel this connection and I don't want to lose it.",
        "Two years in and you still make me forget what I was about to say.",
        "I was going to say something smooth, but you already have my whole attention.",
        "Careful — that smile of yours is the reason I have zero focus today.",
        "I've had two years to get used to you. It has not worked.",
        "You're the only notification I never mute.",
        "If I had a flower for every time you made me smile, I'd have a garden by now.",
        "You didn't just steal my heart, you've had a two-year lease on it.",
        "I'd choose you in every timeline, every version, every time."
    ];
    let lastRizzIndex = -1;
    const rizzLineEl = document.getElementById('rizzLine');
    const rizzBtn = document.getElementById('rizzBtn');
    rizzBtn.addEventListener('click', ()=>{
        rizzLineEl.classList.add('swap');
        setTimeout(()=>{
        let idx;
        do{ idx = Math.floor(Math.random()*rizzLines.length); } while(idx===lastRizzIndex);
        lastRizzIndex = idx;
        rizzLineEl.textContent = rizzLines[idx];
        rizzLineEl.classList.remove('swap');
        }, 350);
    });

    // ---------- Yes / Also Yes quiz ----------
    const quizStage = document.getElementById('quizStage');
    const yesBtn2 = document.getElementById('yesBtn2');
    const yesBtn1 = document.getElementById('yesBtn1');
    const quizResult = document.getElementById('quizResult');
    let dodgeCount = 0;

    function dodge(){
        const stageRect = quizStage.getBoundingClientRect();
        const btnW = yesBtn2.offsetWidth, btnH = yesBtn2.offsetHeight;
        const maxLeft = Math.max(0, stageRect.width - btnW);
        const maxTop = Math.max(0, stageRect.height - btnH);
        const newLeft = Math.random()*maxLeft;
        const newTop = Math.random()*maxTop;
        yesBtn2.style.left = newLeft+'px';
        yesBtn2.style.right = 'auto';
        yesBtn2.style.top = newTop+'px';
        yesBtn2.style.transform = 'translateY(0)';
        dodgeCount++;
        if(dodgeCount>2){
        yesBtn2.textContent = 'Okay fine, still yes ';
        }
    }
    yesBtn2.addEventListener('pointerenter', dodge);
    yesBtn2.addEventListener('touchstart', (e)=>{ e.preventDefault(); dodge(); }, {passive:false});

    function showResult(){
        quizResult.classList.add('show');
    }
    yesBtn1.addEventListener('click', showResult);
    yesBtn2.addEventListener('click', showResult);