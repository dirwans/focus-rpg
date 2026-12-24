"""Racik SFX arcade saka swara neng godot-diaochan, Animation-Soundtracks, lan OneDrive 3Dlabs_workshop/SFX. Mbukak: python hud-preview/arcade-rig/sfx/build.py"""
import subprocess, wave, os
import numpy as np, imageio_ffmpeg as I
SR = 32000
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../..'))
A, OUT = ROOT + '/godot-diaochan/assets/audio/sfx/', ROOT + '/public/assets/arcade-sfx/'
rng = np.random.default_rng(7)
def load(p):
    r = subprocess.run([I.get_ffmpeg_exe(), '-v', 'error', '-i', p, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True)
    x = np.frombuffer(r.stdout, np.float32).astype(float); return x / abs(x).max()
V = A + 'voice/phatphrogstudio-'
S = dict(boom=load(A + 'impact/mecha_land_boom.wav'), clank=load(A + 'mecha/guard_clank.wav'), raisec=load(A + 'mecha/clank_raise.wav'), hyd=load(A + 'mecha/hydraulic.wav'), step=load(A + 'mecha/land_step.wav'), thud=load(A + 'mecha/land_thud.wav'), clench=load(A + 'mecha/servo_clench.wav'), servo=load(A + 'mecha/servo_point.wav'), sa=load(A + 'mecha/step_a.wav'), sb=load(A + 'mecha/step_b.wav'), sc=load(A + 'mecha/step_c.wav'), phx=load(A + 'phoenix_blazing_summon.wav'), sl2=load(A + 'sword/dragon-studio-sword-slice-2-393845.mp3'), sl1=load(A + 'sword/dragon-studio-sword-slice-393847.mp3'), vh=load(V + 'female-fighter-voice-heavy-attack-grunt-544351.mp3'), vl=load(V + 'female-fighter-voice-light-attack-grunt-582534.mp3'), vr=load(V + 'rpg-female-attack-grunt-no-ai-481720.mp3'), slash=load(ROOT + '/godot-diaochan/audio/sfx/diaochan_sword_slash.wav'))
X = os.environ.get('SFX_EXTRA', 'D:/Project-X13Lenovo/Animation-Soundtracks') + '/Characters/Diaochan/'
CO, CY, TR = X + 'Short-Saint-Combo/sfx/', X + 'Short-Saint-Cyclone/sfx/', X + 'Short-Saint-Transform/sfx/'; DG = X + '../../santa_vs_general/sfx/dodge_new/'; OD = 'C:/Users/dirwa/OneDrive/3Dlabs_workshop/SFX/'
for k, q in dict(lx=CO + 'dragon-studio-loud-explosion-425457', ex=CO + 'dragon-studio-explosion-sound-effect-425455', med=CO + 'freesound_community-medium-explosion-40472', epic=CO + 'universfield-epic-cinematic-explosion-454857', slm=CO + 'daviddumaisaudio-sword-slash-with-metallic-impact-185435', sld=CO + 'daviddumaisaudio-sword-slash-with-a-designed-impact-185434', roarw=CO + 'dffdv-monster-warrior-roar-195877', dhurt=CO + 'freesound_community-dragon-hurt-47161', snarl=CO + 'freesound_community-snarlwav-14497', scr=CO + 'freesound_community-monster-screech-90961', zom=CO + 'freesound_community-zombie-pain-1-95166', naz=CY + 'freesound_community-nazgul-scream-1-94999', rock=CY + 'freesound_community-rock-destroy-6409', demon=CY + 'phatphrogstudio-monster-demon-voice-death-defeat-scream-582531', eq=CY + 'themediaguy-earthquake-rumble-amp-cracking-379298', broar=TR + 'yodguard-creature-beam-attack-with-roar-4-482510', blast=TR + 'yodguard-energy-beam-blast-4-482514', chg=TR + 'yodguard-energy-charge-4-482504', ham=DG + 'metal_hammer_hit', grill=DG + 'metal_grill_quick_hit', sam=DG + 'samurai_sword_impact', body=OD + 'universfield-heavy-body-fall-352446', foot=OD + 'audiopapkin-big-robot-footstep-015-445103', cine=OD + 'universfield-impact-cinematic-boom-02-487858').items(): S[k] = load(q + '.mp3')
def c(n, a=0, b=99, r=1.0):  # tugel + ganti nada (r<1 = luwih endhek & dawa)
    x = S[n][int(a * SR):int(b * SR)]
    if r != 1:
        if r > 1: x = flt(x, 0, SR / 2 / r)
        x = np.interp(np.arange(0, len(x) - 1, r), np.arange(len(x)), x)
    return x
def flt(x, lo=0, hi=1e9):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(X * (1 / (1 + (lo / np.maximum(f, 1)) ** 4) if lo else 1) * (1 / (1 + (f / hi) ** 4)), len(x))
def dec(x, t, a=0.002):  # njeblug cepet, ilang alus
    n = np.arange(len(x)) / SR; return x * np.minimum(1, n / a) * np.exp(-n / t)
def fade(x, i=0.01, o=0.08):
    n = len(x); k = np.ones(n); a, b = min(n, int(i * SR)), min(n, int(o * SR)); k[:a] = np.linspace(0, 1, a); k[n - b:] *= np.linspace(1, 0, b); return x * k
def growl(x, hz, d=0.6, drive=3.0):  # geter gorokan + serak
    n = np.arange(len(x)) / SR; j = np.cumsum(hz * (1 + 0.25 * np.interp(np.arange(len(x)), np.arange(0, len(x) + 900, 900), rng.normal(size=len(x) // 900 + 2)[:len(np.arange(0, len(x) + 900, 900))]))) / SR
    return np.tanh(drive * x / (abs(x).max() + 1e-9) * (1 - d + d * (0.5 + 0.5 * np.sin(6.2832 * j)))) 
def mix(*q):  # (swara, banter, telat)
    q = [(x, g, int(t * SR)) for x, g, t in q]; y = np.zeros(max(len(x) + t for x, _, t in q))
    for x, g, t in q: y[t:t + len(x)] += g * x
    return y
def tail(x, t=0.5, g=0.25):  # gema alas cekak
    n = int(t * SR); ir = rng.normal(size=n) * np.exp(-np.arange(n) / SR / (t / 5)); ir = flt(ir, 150, 3500); ir /= np.sqrt((ir ** 2).sum())
    L = len(x) + n; return np.concatenate([x, np.zeros(n)]) + g * np.fft.irfft(np.fft.rfft(x, L) * np.fft.rfft(ir, L), L)
def sub(f0, f1, t, dur, drive=2.2):  # bass nggebug: nada mudhun cepet; drive nambah harmonik ben krungu neng speaker cilik
    n = np.arange(int(dur * SR)) / SR; f = f1 + (f0 - f1) * np.exp(-n / 0.035); y = np.sin(6.2832 * np.cumsum(f) / SR) * np.exp(-n / t) * np.minimum(1, n / 0.0015)
    return np.tanh(drive * y) / np.tanh(drive)
def rumble(x, f, drive=2.5):  # bass ngetutake kandele swara asli (auman, sinar)
    w = int(.06 * SR); e = np.sqrt(np.convolve(x ** 2, np.ones(w) / w, 'same')); e /= e.max(); n = np.arange(len(x)) / SR
    y = (np.sin(6.2832 * f * n + 1.5 * np.sin(6.2832 * 5.3 * n)) + .55 * np.sin(12.5664 * f * n + 3 * np.sin(6.2832 * 5.3 * n))) * (0.7 + 0.3 * np.sin(6.2832 * f / 4 * n)); return np.tanh(drive * y * e)
# jeneng: (nada awal, nada akhir, dawane, banter dibandhing swara asli)
LOW = dict(cut=(170, 70, .06, .7), cutbig=(170, 48, .17, 1.1), chop=(160, 55, .1, 1), block=(200, 90, .06, .5), hurt=(150, 60, .09, .9), fall=(130, 48, .14, 1), step=(130, 70, .035, .7), bullet=(190, 80, .04, .6),
           behstep=(120, 38, .28, 1.7), quake=(135, 33, .95, 1.7), slam=(140, 42, .24, 1.1), root=(130, 50, .16, .8), crystal=(160, 80, .06, .4), swingaxe=None)
RUM = dict(behroar=(43, 1.35), behgroan=(41, 1.2), behdie=(38, 1.35), behhurt=(48, 1), boarroar=(58, .6), boar=(62, .5), boarhurt=(66, .4), boardie=(56, .5), hoproar=(64, .35), improar=(60, .4), puffroar=(70, .3), beam=(45, 1.3), ultcharge=(41, 1.1), whoosh=(50, .35), ray=(56, .5))
def save(name, x, rms=0.2):
    x = x / abs(x).max(); q = LOW.get(name)
    if q: x = mix((x, 1, 0), (sub(*q[:3], q[2] * 5), q[3], 0))
    if name in RUM: x = x + RUM[name][1] * rumble(x, RUM[name][0]) * np.sqrt((x ** 2).max()) * .8
    x = fade(flt(x, 28), 0.001, 0.05); w = int(.05 * SR); e = np.sqrt(np.convolve(x ** 2, np.ones(w) / w, 'same').max()); x = np.tanh(x * rms / e * 1.0 / 0.95) * 0.95
    q = np.where(abs(x) > 0.004)[0]; x = fade(x[q[0]:q[-1]], 0.001, 0.05)
    with wave.open(OUT + name + '.wav', 'wb') as f: f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR); f.writeframes((x * 32767).astype('<i2').tobytes())
    print(f'{name:12} {len(x) / SR:.2f}s peak {abs(x).max():.2f}')
hiss = lambda n, a, t: dec(c('slash', 0.3, 0.3 + n), t, a)
# --- jagoan
save('swing1', mix((fade(c('slash', .12, .6, 1.7), .05, .15), 1, 0)), .13)
save('swing2', mix((fade(c('slash', .1, .65, 1.35), .07, .18), 1, 0), (c('sl1', .1, .6), .25, .02)), .14)
save('swingaxe', mix((fade(c('slash', .1, .7, .85), .14, .25), 1, 0), (fade(c('hyd', .2, .6, .6), .1, .2), .3, 0)), .16)
save('cut', mix((dec(c('slm', .22, 1), .16), 1, 0), (dec(c('rock', .13, .5, 1.3), .05), .6, 0), (dec(c('thud', 0, .3, 1.2), .07), .5, 0)), .34)
save('cutbig', tail(mix((dec(c('sld', .12, 1.6), .4), 1, 0), (dec(c('rock', .13, 1), .16), .7, 0), (dec(c('slm', .24, 1), .15), .6, 0)), .6, .2), .45)
save('chop', mix((dec(c('rock', .13, 1, .95), .13), 1, 0), (dec(c('grill', .09, .5, .75), .09), .5, 0), (dec(c('med', .13, .8, 1.2), .12), .7, 0)), .42)
save('block', tail(mix((dec(c('ham', .21, 1), .2), .8, 0), (dec(c('sam', .22, .9, .8), .18), .6, 0), (dec(c('grill', .09, .5), .08), .6, 0)), .4, .2), .26)
save('hurt', mix((dec(c('clank', .32, .75), .12), .8, 0), (dec(c('thud', 0, .3), .08), .9, 0)), .28)
save('fall', mix((dec(c('body', .72, 1.8), .3), 1, 0), (dec(c('thud', 0, .6), .12), .6, 0)), .32)
save('step', dec(flt(c('sb', .15, .5, 1.5), 90, 3500), .06, .004), .13)
save('dodge', mix((fade(c('slash', .1, .6, 1.15), .08, .2), .7, 0), (fade(c('servo', 0, .35, 1.2), .02, .1), .5, 0)), .12)
# --- bedhil: jeblugan = pucuk dhentuman + desis cekak + buntut gema
def crack(k=1.0, t=.012):  # "CTAK": cetusan 2-9 kHz + wesi ngunci, tanpa ancang-ancang
    n = int(.12 * SR); z = flt(rng.normal(size=n), 1800, 11000); z /= abs(z).max(); e = np.arange(n) / SR
    snap = z * (np.exp(-e / .0022) + .4 * np.exp(-e / t)); snap[:14] += np.array([1, 1, .9, .6, .2, -.3, -.7, -.9, -.8, -.6, -.4, -.2, -.1, 0])
    return mix((snap, 1.0 * k, 0), (dec(flt(c('ham', .225, .5, 1.25), 1800), .02, .0003), .35 * k, .001), (dec(flt(c('rock', .13, .4, 1.5), 1500), .02, .0003), .8 * k, 0))
def shot(r, f0, f1, t, body, dur, k=1.0):  # ctak tajem ndhisiki, dhadha cekak nggebug, bass cekak
    b = mix((dec(c('lx', .06, 1.6, r), body, .0005), .9, 0), (dec(flt(c('med', .13, .8, r), 700), .045, .0004), 1.2, 0), (dec(flt(np.tanh(4 * c('ex', .08, 1.2, r)), 100, 600), body * .7, .001), .7, 0), (sub(f0, f1, t, t * 5, 3), .8, 0))
    b = np.tanh(1.8 * b / abs(b).max()); return mix((b, .62, .0015), (crack(k), 1.0, 0))
def shotsave(name, x, body):  # dudu lewat save(): pucuke aja digiles tanh
    x = flt(x, 38); w = int(.05 * SR); x = x / abs(x).max(); e = np.sqrt(np.convolve(x ** 2, np.ones(w) / w, 'same').max()); g = body / e; y = x * g
    y = np.where(abs(y) < .7, y, np.sign(y) * (.7 + .29 * np.tanh((abs(y) - .7) / .29))); q = np.where(abs(y) > .004)[0]; y = fade(y[q[0]:q[-1]], .0002, .05)
    with wave.open(OUT + name + '.wav', 'wb') as f: f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR); f.writeframes((y * 32767).astype('<i2').tobytes())
shotsave('shot1', tail(shot(1.7, 240, 80, .055, .06, .4, 1.0), .5, .2), .34)
shotsave('shot2', tail(shot(1.5, 225, 70, .07, .08, .5, 1.05), .6, .22), .36)
shotsave('shotbig', tail(mix((shot(.95, 200, 42, .26, .25, 1, 1.1), 1, 0), (dec(c('epic', .08, 2), .4), .35, .004), (dec(c('rock', .13, 1.8, .9), .3), .4, .03)), 1.2, .35), .46)
save('charge', mix((fade(c('clench', 0, .8, 1.25), .3, .05), 1, 0), (fade(c('servo', .7, 1.1, 1.4), .2, .05), .4, .2)), .12)
shotsave('ray', tail(mix((dec(flt(c('blast', 1.8, 2.6, 1.6), 300), .22), .6, .008), (shot(1.35, 220, 60, .1, .1, .5, .9), 1, 0)), .6, .25), .34)
save('bullet', mix((dec(c('grill', .1, .4, 1.3), .04), .8, 0), (dec(c('rock', .14, .4, 1.6), .035), 1, 0)), .2)
# --- kewan: suwara gelut & kicau phoenix diganti nadane + digeter-geter
save('puff', fade(c('vl', .1, .5, 1.75)), .14); save('puffhurt', fade(c('vr', .12, .45, 2.0)), .14); save('puffdie', fade(c('vh', .1, .8, 1.5), .02, .2), .15)
save('puffroar', tail(growl(c('vh', .05, .8, .8), 34, .45, 2), .4, .2), .2)
bird = flt(c('phx', 1.35, 3.3), 900, 7000)
save('hop', fade(c('scr', 4.05, 4.75, 1.5), .02, .15), .12); save('hophurt', fade(c('scr', 4.25, 4.65, 1.9), .01, .08), .12)
save('hopdie', fade(c('scr', 4.0, 5.1, 1.0), .03, .3), .15); save('hoproar', tail(mix((fade(c('naz', .95, 2.6, .95), .03, .5), .8, 0), (fade(c('scr', 4.0, 5.1, .7), .03, .3), .8, 0)), .5, .25), .22)
save('imp', fade(c('zom', .42, .9, 1.25)), .15); save('imphurt', mix((fade(c('zom', .95, 1.3, 1.4)), .8, 0), (dec(c('rock', .13, .5, 1.5), .05), .8, 0)), .17)
save('impdie', mix((fade(c('demon', .1, 1.2, 1.35), .02, .3), 1, 0), (dec(c('rock', .13, 1.3, 1.2), .2), .7, .1)), .2); save('improar', tail(fade(c('demon', .3, 1.7, .85), .03, .4), .5, .25), .25)
save('boar', fade(c('snarl', .2, .9, 1.2), .02, .15), .2); save('boarhurt', fade(c('dhurt', .15, .75, 1.25), .01, .2), .2)
save('boardie', fade(c('dhurt', .15, 1.3, .8), .01, .4), .24); save('boarroar', tail(mix((fade(c('roarw', .15, 1.6, .95), .02, .5), 1, 0), (fade(c('snarl', 2.65, 3.7, .9), .02, .3), .7, 0)), .6, .25), .3)
# --- Behemoth: auman jero, dawa, dilapisi gemuruh
def roar(r, g, n='vh'):
    a = c(n, .04, .85, r); return mix((growl(flt(a, 40, 3200), g, .55, 5), 1, 0), (growl(flt(c(n, .04, .85, r * .72), 30, 1500), g * .7, .6, 5), .8, .04), (fade(flt(c('phx', 0, len(a) / SR * .5, .5), 60, 1400), .2, .5), .8, 0))
save('behroar', tail(mix((fade(c('roarw', .18, 2.4, .62), .02, 1), 1, 0), (fade(flt(c('roarw', .18, 2, .45), 30, 1800), .05, 1.2), .8, .03), (fade(c('naz', 1, 3, .55), .1, 1), .35, .1), (dec(c('cine', .05, 2.2, .8), .8), .5, .05)), 1.2, .35), .52)
save('behgroan', tail(fade(c('snarl', 2.6, 3.75, .62), .1, .5), .8, .3), .32); save('behdie', tail(mix((fade(c('demon', .05, 2, .5), .03, 1), 1, 0), (fade(c('roarw', .18, 2.2, .5), .1, 1.4), .7, .5)), 1.2, .4), .48)
save('behhurt', fade(c('dhurt', .15, 1.2, .7), .02, .4), .2)
save('whoosh', fade(flt(c('slash', .05, .7, .5), 60, 2500), .4, .5), .26)
save('behstep', tail(mix((dec(c('foot', .52, 1.1, .75), .2), 1, 0), (dec(c('body', .72, 1.5, .8), .2), .7, 0)), .4, .15), .42)
save('quake', tail(mix((np.tanh(2.5 * dec(c('lx', .06, 2.7, .72), .75, .0008)), 1.2, 0), (dec(c('rock', .13, 2.4, .7), .6), 1, 0), (dec(c('epic', .08, 2.6, .85), .7), .7, .01), (fade(c('eq', 2.8, 5.2, .9), .05, 1.4), .6, .12)), 1.3, .35), .78)
save('slam', tail(mix((dec(c('med', .13, 1.6, .9), .3), 1, 0), (dec(c('rock', .13, 1.5, .9), .25), .8, 0)), .6, .2), .44)
save('root', mix((dec(c('rock', .13, 1.8, 1.05), .3), 1, 0), (dec(c('eq', 3.0, 4.2, 1.1), .3), .8, .02)), .32)
save('crystal', tail(mix((dec(flt(c('sl2', .36, 1.4, 1.7), 1500), .25), 1, 0), (dec(flt(c('sl1', .24, 1.2, 1.35), 1500), .2), .8, .05), (dec(c('thud', 0, .3, 1.2), .06), .6, 0)), .5, .3), .17)
n = int(1.7 * SR); up = np.interp(np.cumsum(np.linspace(.35, 1.3, n)) % (len(S['clench']) * .6) + .25 * len(S['clench']), np.arange(len(S['clench'])), S['clench'])
save('ultcharge', fade(mix((fade(c('chg', .1, 2.4, 1.35), .1, .05), 1, 0), (up * np.linspace(.05, 1, n) ** 1.5, .5, 0)), .1, .05), .34)
m = int(.95 * SR); buzz = growl(c('phx', .2, 1.2)[:m] + .8 * c('clench', .3, .8, .5)[:m], 57, .5, 3)
save('beam', tail(mix((dec(c('lx', .06, 1.2), .25), .8, 0), (fade(c('broar', .8, 2.3, 1.15), .02, .4), 1, 0), (fade(c('blast', 1.75, 2.8, 1), .02, .4), .8, 0), (fade(c('eq', 3, 4.2), .1, .5), .5, .1)), .8, .3), .56)
