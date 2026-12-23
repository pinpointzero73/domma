// Adapted from the Dearly Told book opening. This sheet lives inside the effect's shadow root.
/** @type {string} */
export const openingStyles = `
:host{display:block;position:absolute;inset:0;container-type:size;isolation:isolate}
.stage{
    position:absolute;inset:0;display:grid;place-items:center;color:#ffe1a0;
    background:radial-gradient(ellipse at center,#1b3853,#081527 75%);
    overflow:hidden;padding:0;border-radius:0;box-sizing:border-box;
    --arrival:calc(.48s / var(--speed));
    --fade-at:calc(var(--last-letter) + var(--arrival) + calc(1s / var(--speed)));
    animation:opening-fade calc(.32s / var(--speed)) ease-in var(--fade-at) forwards
}
.stage div{display:block;position:relative;font:min(var(--fit,11cqw),21cqh,120px)/1 Georgia,serif;white-space:pre}
.stage span{display:inline-block;animation:stamp calc(.17s / var(--speed)) ease-out backwards}
.stage.typewriter{--arrival:calc(.17s / var(--speed))}
.stage.drop{--arrival:calc(.62s / var(--speed))}
.stage.drop span{animation:land var(--arrival) ease-out backwards}
.stage button{position:absolute;z-index:2;bottom:5%;color:white;font:14px system-ui;background:#08152788;border:1px solid #ffffff66;border-radius:20px;padding:7px 16px;cursor:pointer}
@keyframes stamp{from{opacity:0;transform:scale(1.45) rotate(-5deg)}65%{opacity:1;transform:scale(.94)}}
@keyframes land{0%{opacity:0;transform:translateY(-32cqh)}53%{transform:translateY(.12em)}73%{transform:translateY(-.07em)}90%{transform:translateY(.02em)}100%{transform:none}}
@keyframes opening-fade{to{opacity:0}}
/* Leave the last 40ms clear before the opening fades away. */
.stage div::after{
    content:'';position:absolute;right:-.3em;top:-.04em;width:.34em;aspect-ratio:1;
    background:radial-gradient(circle,#fff 8%,#fff5bf 32%,#f8bc60 72%);
    clip-path:polygon(50% 0,58% 38%,72% 28%,62% 42%,100% 50%,62% 58%,72% 72%,58% 62%,50% 100%,42% 62%,28% 72%,38% 58%,0 50%,38% 42%,28% 28%,42% 38%);
    opacity:0;pointer-events:none;animation:title-glint calc(.96s / var(--speed)) ease-in-out calc(var(--fade-at) - calc(1s / var(--speed))) both
}
@keyframes title-glint{
    0%{transform:rotate(-25deg) scale(.15);opacity:0}
    28%{transform:rotate(-5deg) scale(1);opacity:1}
    72%{transform:rotate(8deg) scale(.93);opacity:1}
    100%{transform:rotate(25deg) scale(.2);opacity:0}
}

.stage.no-star div::after{content:none}
.stage div:has(img){line-height:0}
.stage div img{display:block;max-width:76cqw;max-height:36cqh;object-fit:contain}
.stage.paused,.stage.paused *,.stage.paused::before,.stage.paused::after,.stage.paused div::after{animation-play-state:paused!important}
/* Each opening shares the title, final star and skip control. */
.stage:is(.aurora,.curtain,.moon,.gilded,.ripple) span{
    animation:ink-arrive var(--arrival) ease-out backwards
}
@keyframes ink-arrive{from{opacity:0;filter:blur(.09em);transform:translateY(.18em)}}
.stage.aurora{background:linear-gradient(#050f24,#173856);color:#fff7d9}
.stage.aurora::before,.stage.aurora::after{
    content:'';position:absolute;inset:-25%;pointer-events:none;
    background:radial-gradient(ellipse 52% 43% at 50% 5%,transparent 40%,#77f9ce38 68%,#5de3bc99 90%,transparent 100%);
    animation:polar-light calc(3s / var(--speed)) ease-in-out both
}
.stage.aurora::after{
    background:radial-gradient(ellipse 55% 40% at 50% 96%,transparent 35%,#8876ff80 85%,transparent);
    animation-direction:reverse
}
@keyframes polar-light{from{transform:translateX(-12%) rotate(-12deg)}to{transform:translateX(12%) rotate(9deg)}}
.stage.curtain{background:radial-gradient(ellipse,#572136,#160b1c 76%)}
.stage.curtain::before,.stage.curtain::after{
    content:'';pointer-events:none;position:absolute;inset:0 auto 0 0;width:51%;z-index:1;
    background:linear-gradient(100deg,#31071566,transparent 58%,#28041088),
        repeating-linear-gradient(90deg,#310616,#95253c 5cqw,#671028 8cqw,#310616 11cqw);
    border-right:3px double #e6bb66;box-shadow:0 0 24px #120616;
    animation:draw-curtain calc(1.26s / var(--speed)) cubic-bezier(.42,0,.19,1) both
}
.stage.curtain::after{left:auto;right:0;scale:-1 1;animation-name:draw-right}
@keyframes draw-curtain{to{translate:-91% 0}}
@keyframes draw-right{to{translate:91% 0}}
.stage.gilded{background:radial-gradient(ellipse,#21483e,#061e1b 80%)}
.stage.gilded div{padding-block:.22em;border-block:1px solid #d8b57670}
.stage.gilded span{
    background:linear-gradient(115deg,#c99446,#ffe7a3 34%,#fffef1 49%,#e0ad5d 65%,#ffe8ab);
    background-size:320% 100%;background-clip:text;color:transparent;
    animation:gold-leaf var(--arrival) ease-out both
}
@keyframes gold-leaf{from{opacity:0;background-position:100%}to{opacity:1;background-position:0}}
.stage.moon{background:linear-gradient(#120e2c,#34355b 64%,#8d5266);color:#fff3dc}
.stage.moon::before{
    content:'';position:absolute;bottom:calc(50% + min(9cqw,14cqh));width:min(12cqw,14cqh);aspect-ratio:1;border-radius:50%;
    box-shadow:inset min(3cqw,3cqh) -1cqh #ffedc3;filter:drop-shadow(0 0 16px #f7c96d99);
    animation:moonrise calc(1.45s / var(--speed)) ease-out both
}
@keyframes moonrise{from{opacity:0;transform:translateY(60%) rotate(-40deg)}to{opacity:1;transform:rotate(-24deg)}}
.stage.ripple{background:radial-gradient(ellipse at bottom,#226779,#081f3b 80%);color:#e3fcff}
.stage.ripple span{animation-name:letter-wave}
@keyframes letter-wave{from{opacity:0;transform:translateY(.28em)}56%{transform:translateY(-.1em)}to{transform:none}}
.stage.ripple::before,.stage.ripple::after{
    content:'';pointer-events:none;position:absolute;top:calc(50% + min(10cqw,16cqh));width:42%;height:4%;
    border:1px solid #a1f2ff;border-radius:50%;animation:water-ring calc(1.7s / var(--speed)) ease-out calc(.12s / var(--speed)) both
}
.stage.ripple::after{animation-delay:calc(.54s / var(--speed))}
@keyframes water-ring{from{opacity:0;transform:scale(.06)}25%{opacity:.68}to{opacity:0;transform:scale(1.65)}}


/* The wordmark brakes at the first letter. The remaining letters catch up in sequence. */
.stage.rush{--arrival:calc(.76s / var(--speed))}
.stage.rush div{
    transform-origin:left center;
    animation:wordmark-rush calc(1.48s / var(--speed)) linear both
}
.stage.rush span{
    transform-origin:left 75%;
    animation:letter-brake var(--arrival) ease-in-out both
}
@keyframes wordmark-rush{
    0%{transform:translateX(105cqw);animation-timing-function:cubic-bezier(.36,0,.8,.42)}
    39%{transform:translateX(-.09em);animation-timing-function:ease-out}
    55%{transform:translateX(-.12em) scaleX(.55);animation-timing-function:cubic-bezier(.3,0,.25,1)}
    87%{transform:translateX(.025em) scaleX(1.035);animation-timing-function:ease-out}
    100%{transform:none}
}
@keyframes letter-brake{
    0%{transform:none}
    24%{transform:translateX(-.08em) skewX(12deg) scale(1.14,1.08)}
    45%{transform:translateX(-.045em) skewX(5deg) scale(1.09,1.04)}
    82%{transform:translateX(.015em) skewX(-3deg)}
    100%{transform:none}
}
`;
