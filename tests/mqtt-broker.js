// Un piccolissimo server di messaggi MQTT (su WebSocket) per le prove del "piano B" del multiplayer.
// Fa solo quello che serve al gioco: CONNECT (con il testamento), SUBSCRIBE (argomenti esatti), PUBLISH, PING, DISCONNECT.
const crypto = require('crypto');

function attach(srv, path) {
  const subs = new Map();   // argomento → Set di client
  const seen = srv.mqttSeen = [];   // gli ultimi messaggi passati di qui (per controllare che siano criptati)
  srv.on('upgrade', (req, sock) => {
    if (req.url.split('?')[0] !== path) { sock.destroy(); return; }
    const acc = crypto.createHash('sha1').update(req.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
    sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + acc + '\r\nSec-WebSocket-Protocol: mqtt\r\n\r\n');
    const cl = { sock, topics: new Set(), will: null, bye: false };
    let wsBuf = Buffer.alloc(0), mq = Buffer.alloc(0);
    const sendWs = data => {
      const n = data.length, head = n < 126 ? Buffer.from([0x82, n]) : n < 65536 ? Buffer.from([0x82, 126, n >> 8, n & 255]) : Buffer.concat([Buffer.from([0x82, 127]), (() => { const b = Buffer.alloc(8); b.writeBigUInt64BE(BigInt(n)); return b; })()]);
      try { sock.write(Buffer.concat([head, data])); } catch (e) { /* chiuso */ }
    };
    cl.send = sendWs;
    const pkt = (h, body) => { const L = []; let x = body.length; do { let d = x % 128; x = Math.floor(x / 128); if (x) d |= 128; L.push(d); } while (x); return Buffer.concat([Buffer.from([h]), Buffer.from(L), body]); };
    const str = s => { const b = Buffer.isBuffer(s) ? s : Buffer.from(s); return Buffer.concat([Buffer.from([b.length >> 8, b.length & 255]), b]); };
    const publish = (topic, payload) => { seen.push(payload); if (seen.length > 500) seen.shift(); fwd(topic, payload); };
    const fwd = (topic, payload) => { (subs.get(topic) || new Set()).forEach(c => c.send(pkt(0x30, Buffer.concat([str(topic), payload])))); };
    const gone = () => {
      if (cl.dead) return; cl.dead = true;
      cl.topics.forEach(t => { const s = subs.get(t); if (s) s.delete(cl); });
      if (cl.will && !cl.bye) fwd(cl.will.topic, cl.will.payload);
    };
    const onMqtt = () => {
      for (;;) {
        if (mq.length < 2) return;
        let mul = 1, len = 0, i = 1, b;
        do { if (i >= mq.length) return; b = mq[i++]; len += (b & 127) * mul; mul *= 128; } while (b & 128);
        if (mq.length < i + len) return;
        const h = mq[0], body = mq.subarray(i, i + len); mq = mq.subarray(i + len);
        const type = h >> 4;
        if (type === 1) {   // CONNECT
          let j = 0; const rd = () => { const l = (body[j] << 8) | body[j + 1]; const v = body.subarray(j + 2, j + 2 + l); j += 2 + l; return v; };
          rd(); j += 1; const flags = body[j]; j += 3; rd();
          if (flags & 4) { const t = rd().toString(); cl.will = { topic: t, payload: Buffer.from(rd()) }; }
          sendWs(Buffer.from([0x20, 2, 0, 0]));
        } else if (type === 8) {   // SUBSCRIBE
          const id = body.subarray(0, 2); let j = 2; const codes = [];
          while (j < body.length) { const l = (body[j] << 8) | body[j + 1]; const t = body.subarray(j + 2, j + 2 + l).toString(); j += 3 + l; cl.topics.add(t); if (!subs.has(t)) subs.set(t, new Set()); subs.get(t).add(cl); codes.push(1); }
          sendWs(pkt(0x90, Buffer.concat([id, Buffer.from(codes)])));
        } else if (type === 3) {   // PUBLISH
          const qos = (h >> 1) & 3, l = (body[0] << 8) | body[1], t = body.subarray(2, 2 + l).toString(); let j = 2 + l;
          if (qos > 0) { sendWs(Buffer.from([0x40, 2, body[j], body[j + 1]])); j += 2; }
          publish(t, Buffer.from(body.subarray(j)));
        } else if (type === 12) sendWs(Buffer.from([0xd0, 0]));   // PING
        else if (type === 14) { cl.bye = true; }                    // DISCONNECT: niente testamento
      }
    };
    sock.on('data', d => {
      wsBuf = Buffer.concat([wsBuf, d]);
      for (;;) {
        if (wsBuf.length < 2) return;
        const op = wsBuf[0] & 15, masked = wsBuf[1] & 128; let n = wsBuf[1] & 127, i = 2;
        if (n === 126) { if (wsBuf.length < 4) return; n = wsBuf.readUInt16BE(2); i = 4; } else if (n === 127) { if (wsBuf.length < 10) return; n = Number(wsBuf.readBigUInt64BE(2)); i = 10; }
        const mask = masked ? wsBuf.subarray(i, i + 4) : null; if (masked) i += 4;
        if (wsBuf.length < i + n) return;
        const p = Buffer.from(wsBuf.subarray(i, i + n)); wsBuf = wsBuf.subarray(i + n);
        if (mask) for (let k = 0; k < p.length; k++) p[k] ^= mask[k & 3];
        if (op === 8) { try { sock.end(Buffer.from([0x88, 0])); } catch (e) { /* niente */ } gone(); return; }
        if (op === 2 || op === 0) { mq = Buffer.concat([mq, p]); onMqtt(); }
      }
    });
    sock.on('close', gone); sock.on('error', gone);
  });
}
module.exports = { attach };
