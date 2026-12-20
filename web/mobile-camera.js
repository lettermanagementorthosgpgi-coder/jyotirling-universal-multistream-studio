"use strict";

(() => {
  const preview = document.querySelector("#preview");
  const endpointInput = document.querySelector("#endpoint");
  const cameraButton = document.querySelector("#camera");
  const startButton = document.querySelector("#start");
  const stopButton = document.querySelector("#stop");
  const status = document.querySelector("#status");

  let localStream = null;
  let peer = null;
  let whipResource = null;

  function setStatus(message) {
    status.textContent = message;
  }

  function waitForIceGathering(pc) {
    if (pc.iceGatheringState === "complete") return Promise.resolve();
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        pc.removeEventListener("icegatheringstatechange", check);
        reject(new Error("ICE candidate gathering timed out."));
      }, 15000);
      function check() {
        if (pc.iceGatheringState === "complete") {
          clearTimeout(timeout);
          pc.removeEventListener("icegatheringstatechange", check);
          resolve();
        }
      }
      pc.addEventListener("icegatheringstatechange", check);
    });
  }

  async function startCamera() {
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      throw new Error("कैमरा अनुमति के लिए यह पेज trusted HTTPS पर खोलें (या localhost)।");
    }
    localStream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true },
      video: {
        facingMode: { ideal: "environment" },
        width: { ideal: 1280 },
        height: { ideal: 720 },
        frameRate: { ideal: 30, max: 30 }
      }
    });
    preview.srcObject = localStream;
    await preview.play();
    startButton.disabled = false;
    cameraButton.disabled = true;
    setStatus("कैमरा चालू है। अब Secure WHIP endpoint भरकर स्ट्रीम शुरू करें।");
  }

  async function startPublish() {
    const endpoint = endpointInput.value.trim();
    const parsed = new URL(endpoint);
    if (parsed.protocol !== "https:") {
      throw new Error("WHIP endpoint HTTPS होना चाहिए।");
    }
    if (!localStream) throw new Error("पहले कैमरा चालू करें।");

    peer = new RTCPeerConnection({ iceServers: [] });
    for (const track of localStream.getTracks()) {
      peer.addTrack(track, localStream);
    }

    const offer = await peer.createOffer();
    await peer.setLocalDescription(offer);
    await waitForIceGathering(peer);

    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/sdp" },
      body: peer.localDescription.sdp
    });
    if (response.status !== 201) {
      const detail = await response.text().catch(() => "");
      throw new Error("WHIP publish असफल (HTTP " + response.status + "). " + detail.slice(0, 240));
    }

    const answer = await response.text();
    const location = response.headers.get("Location");
    if (location) whipResource = new URL(location, endpoint).toString();
    await peer.setRemoteDescription({ type: "answer", sdp: answer });

    startButton.disabled = true;
    stopButton.disabled = false;
    setStatus("WebRTC publish request स्वीकार हुई। MediaMTX और platform relay status अलग से जाँचें।");
  }

  async function stopPublish() {
    if (peer) {
      peer.getSenders().forEach((sender) => sender.track?.stop());
      peer.close();
      peer = null;
    }
    if (whipResource) {
      try { await fetch(whipResource, { method: "DELETE" }); } catch {}
      whipResource = null;
    }
    if (localStream) {
      localStream.getTracks().forEach((track) => track.stop());
      localStream = null;
    }
    preview.srcObject = null;
    cameraButton.disabled = false;
    startButton.disabled = true;
    stopButton.disabled = true;
    setStatus("स्ट्रीम और कैमरा बंद कर दिए गए।");
  }

  cameraButton.addEventListener("click", async () => {
    cameraButton.disabled = true;
    try { await startCamera(); }
    catch (error) { cameraButton.disabled = false; setStatus(error.message); }
  });

  startButton.addEventListener("click", async () => {
    startButton.disabled = true;
    setStatus("WebRTC कनेक्शन बनाया जा रहा है…");
    try { await startPublish(); }
    catch (error) {
      peer?.close();
      peer = null;
      startButton.disabled = !localStream;
      setStatus(error.message);
    }
  });

  stopButton.addEventListener("click", stopPublish);
  window.addEventListener("pagehide", () => {
    peer?.close();
    localStream?.getTracks().forEach((track) => track.stop());
  });
})();
