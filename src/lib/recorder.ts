export function startRecorder(root: HTMLElement) {
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') return;
  const start = root.querySelector<HTMLButtonElement>('[data-record]')!;
  const stop = root.querySelector<HTMLButtonElement>('[data-stop]')!;
  const player = root.querySelector<HTMLAudioElement>('[data-record-play]')!;
  const status = root.querySelector<HTMLElement>('[data-record-status]')!;
  let recorder: MediaRecorder | undefined;
  let stream: MediaStream | undefined;
  let url: string | undefined;
  start.hidden = false;
  stop.hidden = false;
  stop.disabled = true;

  function release() {
    stream?.getTracks().forEach(track => track.stop());
    stream = undefined;
    stop.disabled = true;
    start.disabled = false;
  }

  start.addEventListener('click', async () => {
    start.disabled = true;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recorder = new MediaRecorder(stream);
      const parts: Blob[] = [];
      recorder.ondataavailable = event => { if (event.data.size) parts.push(event.data); };
      recorder.onstop = () => {
        release();
        if (!parts.length) return;
        if (url) URL.revokeObjectURL(url);
        url = URL.createObjectURL(new Blob(parts, { type: parts[0].type }));
        player.src = url;
        player.hidden = false;
        status.textContent = 'Запись можно прослушать до закрытия страницы.';
      };
      recorder.onerror = () => {
        release();
        status.textContent = 'Запись прервана.';
      };
      recorder.start();
      stop.disabled = false;
      status.textContent = 'Идёт запись.';
    } catch {
      release();
      status.textContent = 'Микрофон недоступен. Можно произнести ответ без записи.';
    }
  });
  stop.addEventListener('click', () => { if (recorder?.state === 'recording') recorder.stop(); });
  window.addEventListener('pagehide', () => {
    release();
    if (url) URL.revokeObjectURL(url);
  }, { once: true });
}
