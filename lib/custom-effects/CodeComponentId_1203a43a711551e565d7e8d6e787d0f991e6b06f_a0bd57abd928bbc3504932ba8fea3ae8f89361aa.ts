// @ts-nocheck

// Property metadata is only used in Figma Design, so this is a no-op.
function defineProperties(
  _component: unknown,
  _properties: unknown,
): void {}

export default function Effect() { }
export function setup(device, frame) {
    var wgsl = `
diagnostic(off,derivative_uniformity);
struct Uniforms {
  frameData: vec4f,
  inputDimsData: vec4f,
  color1: vec4f,
  color2: vec4f,
  color3: vec4f,
  brightness: vec4f,
  speed: vec4f,
  density: vec4f,
  waveStrength: vec4f,
  angle: vec4f,
  grainOn: vec4f,
};
@group(0) @binding(0) var<uniform> u: Uniforms;

struct VsIn {
  @location(0) pos: vec2f,
  @location(1) uv: vec2f,
};
struct VsOut {
  @builtin(position) position: vec4f,
  @location(0) uv: vec2f,
};

fn hash12(p2: vec2f) -> f32 {

  var p3 = fract(vec3f(p2.x, p2.y, p2.x) * 0.1031);

  p3 += dot(p3, vec3f(p3.y + 33.33, p3.z + 33.33, p3.x + 33.33));

  return fract((p3.x + p3.y) * p3.z);

}

@vertex fn vs_main(in: VsIn) -> VsOut {
  var out: VsOut;
  out.position = vec4f(in.pos, 0.0, 1.0);
  out.uv = in.uv;
  return out;
}

@fragment fn fs_main(@location(0) outputUv_in: vec2f) -> @location(0) vec4f {
  let time = u.frameData.x;
  let outputUv = outputUv_in;
  let dims = max(u.frameData.yz, vec2f(1.0));
  let inputDims = max(u.inputDimsData.xy, vec2f(1.0));
  let inputTexel = vec2f(1.0) / inputDims;
  let uv = outputUv;
  // texel and aspect are input-relative to match uv. Zoom fills rescale texel
  // alongside their uv redefinition below (see zoomLocal).
  let texel = inputTexel;
  let aspect = inputDims.x / max(inputDims.y, 1.0);
  let color1 = u.color1;
  let color2 = u.color2;
  let color3 = u.color3;
  let brightness = u.brightness.x;
  let speed = u.speed.x;
  let density = u.density.x;
  let waveStrength = u.waveStrength.x;
  let angle = u.angle.x;
  let grainOn = u.grainOn.x >= 0.5;
  // aspect-correct pixel coords
  let p = uv * dims;
  let minDim = min(dims.x, dims.y);
  // rotation
  let rad = angle * 3.14159265 / 180.0;
  let cs = cos(rad);
  let sn = sin(rad);
  // centered rotated coords normalised to minDim
  let cx = (p.x - dims.x * 0.5) / minDim;
  let cy = (p.y - dims.y * 0.5) / minDim;
  let rx = cx * cs - cy * sn;
  let ry = cx * sn + cy * cs;
  let t = time * speed;
  // wave displacement (amplitude=1, frequency=5.5 baked)
  let freq = 5.5;
  let wave1 = sin(rx * density * 3.0 + t * 1.3) * 0.5;
  let wave2 = sin(ry * density * 2.5 - t * 0.9 + 1.7) * 0.5;
  let wave3 = sin((rx + ry) * freq * density * 0.4 + t * 0.7) * 0.3;
  let displacement = (wave1 + wave2 + wave3) * waveStrength * 0.04;
  // gradient parameter along rotated + displaced axis
  let grad = clamp((ry + displacement) * 0.8 + 0.5, 0.0, 1.0);
  // mix three colours
  let c1 = vec3f(color1.r, color1.g, color1.b);
  let c2 = vec3f(color2.r, color2.g, color2.b);
  let c3 = vec3f(color3.r, color3.g, color3.b);
  var col = mix(c1, c2, smoothstep(0.0, 0.55, grad));
  col = mix(col, c3, smoothstep(0.45, 1.0, grad));
  // soft directional lighting approximation
  let lightDir = normalize(vec3f(0.4, 0.6, 1.0));
  let nx = (wave1 + wave3) * waveStrength * 0.06;
  let ny = (wave2 + wave3) * waveStrength * 0.06;
  let nrm = normalize(vec3f(-nx, -ny, 1.0));
  let diffuse = max(dot(nrm, lightDir), 0.0) * 0.3 + 0.7;
  col = col * diffuse * brightness;
  // grain
  if grainOn {
    let grain = (hash12(uv * dims + vec2f(fract(time * 7.13), fract(time * 3.71))) - 0.5) * 0.08;
    col += vec3f(grain, grain, grain);
  }
  col = clamp(col, vec3f(0.0), vec3f(1.0));
  return vec4f(col, 1.0);
}
`;
    frame.state.module = device.createShaderModule({ code: wgsl });
    frame.state.pipeline = null;
    frame.state.pipelineFormat = null;
    frame.state.quad = device.createBuffer({
        size: 6 * 4 * 4,
        usage: GPUBufferUsage.VERTEX,
        mappedAtCreation: true,
    });
    new Float32Array(frame.state.quad.getMappedRange()).set([
        -1, -1, 0, 1,
        1, -1, 1, 1,
        -1, 1, 0, 0,
        -1, 1, 0, 0,
        1, -1, 1, 1,
        1, 1, 1, 0,
    ]);
    frame.state.quad.unmap();
    frame.state.uniformBuf = device.createBuffer({
        size: 176,
        usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    });
}
export function render(device, frame) {
    var params = frame.params || {};
    function finiteNumber(value, fallback) {
        var num = Number(value);
        return Number.isFinite(num) ? num : fallback;
    }
    function numberParam(name, fallback) {
        return finiteNumber(params[name], fallback);
    }
    function boolParam(name, fallback) {
        if (typeof params[name] === 'boolean')
            return params[name] ? 1 : 0;
        return fallback ? 1 : 0;
    }
    function colorParam(name, fallback) {
        var value = params[name] || {};
        return [
            finiteNumber(value.r, fallback[0]),
            finiteNumber(value.g, fallback[1]),
            finiteNumber(value.b, fallback[2]),
            finiteNumber(value.a, fallback[3]),
        ];
    }
    var output = frame.output || {};
    var width = Math.max(1, finiteNumber(output.width, 1));
    var height = Math.max(1, finiteNumber(output.height, 1));
    var time = finiteNumber(frame.time, 0);
    var inputWidth = width;
    var inputHeight = height;
    device.queue.writeBuffer(frame.state.uniformBuf, 0, new Float32Array([
        time, width, height, 0,
        inputWidth, inputHeight, 0, 0,
        ...colorParam("color1", [0, 0.067, 1, 1]),
        ...colorParam("color2", [0.859, 0.627, 0.855, 1]),
        ...colorParam("color3", [0.816, 0.737, 0.882, 1]),
        numberParam("brightness", 1.2), 0, 0, 0,
        numberParam("speed", 0.4), 0, 0, 0,
        numberParam("density", 1.3), 0, 0, 0,
        numberParam("waveStrength", 4), 0, 0, 0,
        numberParam("angle", 50), 0, 0, 0,
        boolParam("grainOn", true), 0, 0, 0,
    ]));
    var outputFormat = frame.output.format;
    if (frame.state.pipeline == null || frame.state.pipelineFormat !== outputFormat) {
        frame.state.pipeline = device.createRenderPipeline({
            layout: 'auto',
            vertex: {
                module: frame.state.module,
                entryPoint: 'vs_main',
                buffers: [{
                        arrayStride: 16,
                        attributes: [
                            { shaderLocation: 0, format: 'float32x2', offset: 0 },
                            { shaderLocation: 1, format: 'float32x2', offset: 8 },
                        ],
                    }],
            },
            fragment: {
                module: frame.state.module,
                entryPoint: 'fs_main',
                targets: [{ format: outputFormat }],
            },
            primitive: { topology: 'triangle-list' },
        });
        frame.state.pipelineFormat = outputFormat;
    }
    var bindGroup = device.createBindGroup({
        layout: frame.state.pipeline.getBindGroupLayout(0),
        entries: [
            { binding: 0, resource: { buffer: frame.state.uniformBuf } },
        ],
    });
    var encoder = device.createCommandEncoder();
    var pass = encoder.beginRenderPass({
        colorAttachments: [{
                view: frame.output.createView(),
                loadOp: 'clear',
                clearValue: { r: 0, g: 0, b: 0, a: 0 },
                storeOp: 'store',
            }],
    });
    pass.setPipeline(frame.state.pipeline);
    pass.setBindGroup(0, bindGroup);
    pass.setVertexBuffer(0, frame.state.quad);
    pass.draw(6);
    pass.end();
    device.queue.submit([encoder.finish()]);
}
defineProperties(Effect, {
    "color1": { type: "color", label: "Color 1", defaultValue: { "r": 0, "g": 0.067, "b": 1, "a": 1 } },
    "color2": { type: "color", label: "Color 2", defaultValue: { "r": 0.859, "g": 0.627, "b": 0.855, "a": 1 } },
    "color3": { type: "color", label: "Color 3", defaultValue: { "r": 0.816, "g": 0.737, "b": 0.882, "a": 1 } },
    "brightness": { type: "number", label: "Brightness", defaultValue: 1.2, control: "slider", min: 0.5, max: 2, step: 0.05 },
    "speed": { type: "number", label: "Speed", defaultValue: 0.4, control: "slider", min: 0, max: 2, step: 0.05 },
    "density": { type: "number", label: "Wave Density", defaultValue: 1.3, control: "slider", min: 0.5, max: 3, step: 0.1 },
    "waveStrength": { type: "number", label: "Wave Strength", defaultValue: 4, control: "slider", min: 0, max: 10, step: 0.1 },
    "angle": { type: "number", label: "Angle", defaultValue: 50, control: "slider", min: 0, max: 360, step: 1 },
    "grainOn": { type: "boolean", label: "Grain", defaultValue: true },
});

export const manifest = {
  "version": 3,
  "name": "Animated ShaderGradient",
  "isAnimated": true,
  "usesMouse": false,
  "renderScaleAware": true
}
