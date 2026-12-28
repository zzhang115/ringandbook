(() => {
  'use strict';
  const videos = {
    I3uVDvsrRqM: { title: 'Stop Losing Jobs to Missed Calls', eventTitle: 'missed_calls_business_overview' },
    '4eVvqsl6CsI': { title: 'After-hours appointment booking call demo', eventTitle: 'after_hours_ai_receptionist_demo' },
  };
  const pending = new Map();
  const players = new Map();
  let apiRequested = false;

  function connectPlayer(iframe, videoId) {
    if (!window.YT?.Player || players.has(iframe.id)) return;
    let tracked = false;
    const trackPlaying = event => {
      if (event.data !== window.YT.PlayerState.PLAYING) return;
      for (const [id, other] of players) {
        if (id !== iframe.id) {
          try { other.pauseVideo?.(); } catch { /* Another player may not be ready yet. */ }
        }
      }
      if (tracked) return;
      // The shared tracker enforces the visitor's analytics choice.
      // Do not consume the start if consent was declined and can still change.
      const sent = window.rabTrackEvent?.('video_start', {
        video_id: videoId,
        video_title: videos[videoId].eventTitle,
        video_location: window.location.pathname === '/' || window.location.pathname === '/index.html' ? 'homepage' : 'overview_page',
      });
      tracked = Boolean(sent);
    };
    const player = new window.YT.Player(iframe.id, {
      events: {
        onStateChange: trackPlaying,
        onReady: event => trackPlaying({ data: event.target.getPlayerState() }),
      },
    });
    players.set(iframe.id, player);
    pending.delete(iframe.id);
  }

  function loadApi() {
    if (window.YT?.Player) {
      for (const { iframe, videoId } of pending.values()) connectPlayer(iframe, videoId);
      return;
    }
    if (apiRequested) return;
    apiRequested = true;
    const previousReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previousReady?.();
      for (const { iframe, videoId } of pending.values()) connectPlayer(iframe, videoId);
    };
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    script.async = true;
    document.head.append(script);
  }

  document.addEventListener('click', event => {
    const link = event.target.closest('a[data-video-target]');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || (event.button !== undefined && event.button !== 0)) return;
    const frame = document.getElementById(link.dataset.videoTarget);
    if (!frame) return;
    const cover = frame.querySelector('.video-cover');
    const videoId = cover?.dataset.videoId;
    const existing = frame.querySelector('iframe');
    if (!existing && !videos[videoId]) return;
    event.preventDefault();
    // Avoid two simultaneous conversations when the visitor switches videos.
    for (const [id, player] of players) {
      if (id !== existing?.id) {
        try { player.pauseVideo?.(); } catch { /* A player may still be initializing. */ }
      }
    }
    if (existing) {
      players.get(existing.id)?.playVideo?.();
      existing.focus();
      return;
    }
    const iframe = document.createElement('iframe');
    iframe.id = `${frame.id}-player`;
    iframe.title = videos[videoId].title;
    iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    iframe.allowFullscreen = true;
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    const url = new URL(`https://www.youtube-nocookie.com/embed/${videoId}`);
    url.search = new URLSearchParams({ autoplay: '1', enablejsapi: '1', playsinline: '1', origin: window.location.origin }).toString();
    iframe.src = url.href;
    cover.replaceWith(iframe);
    pending.set(iframe.id, { iframe, videoId });
    iframe.focus();
    loadApi();
  });
})();
