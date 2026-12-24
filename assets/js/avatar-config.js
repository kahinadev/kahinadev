// ===============================================
// AVATAR CONFIG
// Timings and list of expressions. To add an expression,
// add its images and one entry in "expressions".
// ===============================================

window.KaAvatarConfig = {
    path: "assets/img/avatar/",

    timings: {
        wake: 1500,         // closed to open, in ms
        minSleep: 1500,     // time asleep on arrival before a hover can wake her
        blink: 260,
        blinkEvery: [2800, 7500]
    },

    // Every image is drawn on the same 1176 x 1337 canvas.
    // "eyes" is a strip of 13 frames: 0 closed, 6 half open, 12 open.
    canvas: { width: 1176, height: 1337 },
    eyes: { x: 388, y: 330, width: 400, height: 110, frames: 13 },

    expressions: {
        neutral: {
            eyes: "neutral-eyes.webp",
            neon: "neutral-neon.webp"
        }
    }
};
