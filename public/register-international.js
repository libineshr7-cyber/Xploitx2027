(function () {
  'use strict';

  let currentCaptchaToken = '';
  let proofDataUrl = '';

  function setAlert(message, type) {
    const banner = document.getElementById('intl-alert-banner');
    if (!banner) return;
    if (!message) {
      banner.classList.add('hidden');
      banner.textContent = '';
      return;
    }
    banner.className = 'p-3 mb-4 rounded-xl text-xs font-semibold ' + (
      type === 'error'
        ? 'bg-red-50 border border-red-200 text-red-900'
        : 'bg-blue-50 border border-blue-200 text-blue-900'
    );
    banner.textContent = message;
  }

  function updateIntlFeeSummary() {
    const sel = document.getElementById('intlTeamSize');
    const out = document.getElementById('intl-fee-summary');
    if (!sel || !out) return;
    const n = parseInt(sel.value, 10) || 1;
    out.textContent = `$5 × ${n} Member${n > 1 ? 's' : ''} = $${n * 5} USD Total`;
  }

  async function loadCaptcha() {
    const qEl = document.getElementById('intl-captcha-question');
    const ansEl = document.getElementById('intlCaptchaAnswer');
    if (!qEl) return;
    qEl.textContent = 'Loading security check...';
    if (ansEl) ansEl.value = '';
    try {
      const resp = await fetch('/api/auth/captcha-challenge', { cache: 'no-store' });
      const data = await resp.json();
      if (data && data.token && data.question) {
        currentCaptchaToken = data.token;
        qEl.textContent = data.question;
      } else {
        qEl.textContent = 'Unavailable — click refresh';
      }
    } catch (_) {
      qEl.textContent = 'Network error — click refresh';
    }
  }

  function compressProofFile(file) {
    return new Promise((resolve) => {
      if (!file) return resolve('');
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const maxDim = 1200;
          let w = img.width;
          let h = img.height;
          if (w > maxDim || h > maxDim) {
            if (w >= h) {
              h = Math.round((h * maxDim) / w);
              w = maxDim;
            } else {
              w = Math.round((w * maxDim) / h);
              h = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', 0.78));
        };
        img.onerror = () => resolve('');
        img.src = reader.result;
      };
      reader.onerror = () => resolve('');
      reader.readAsDataURL(file);
    });
  }

  async function handleInternationalSubmit(e) {
    e.preventDefault();
    setAlert('');

    const teamName = (document.getElementById('intlTeamName')?.value || '').trim();
    const leaderName = (document.getElementById('intlLeaderName')?.value || '').trim();
    const country = (document.getElementById('intlCountry')?.value || '').trim();
    const email = (document.getElementById('intlEmail')?.value || '').trim();
    const institution = (document.getElementById('intlInstitution')?.value || '').trim();
    const teamSize = parseInt(document.getElementById('intlTeamSize')?.value || '1', 10) || 1;
    const discord = (document.getElementById('intlDiscord')?.value || '').trim();
    const paymentReference = (document.getElementById('intlPaymentRef')?.value || '').trim();
    const captchaAnswer = (document.getElementById('intlCaptchaAnswer')?.value || '').trim();

    if (!currentCaptchaToken || !captchaAnswer) {
      setAlert('Please solve the anti-bot security question before submitting.', 'error');
      return;
    }

    const btn = document.getElementById('btn-submit-intl');
    const origHtml = btn ? btn.innerHTML : '';
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Submitting Registration...';
    }

    try {
      const resp = await fetch('/api/auth/register-international', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          teamName,
          leaderName,
          country,
          email,
          institution,
          teamSize,
          discord,
          paymentReference,
          paymentProofData: proofDataUrl,
          captchaToken: currentCaptchaToken,
          captchaAnswer
        })
      });
      const data = await resp.json();
      if (!resp.ok || !data.success) {
        setAlert(data.error || 'Could not complete registration. Please check your details.', 'error');
        await loadCaptcha();
        return;
      }

      const form = document.getElementById('intl-interest-form');
      const successBox = document.getElementById('intl-success-msg');
      const teamIdOut = document.getElementById('intl-confirmed-team-id');
      const detailOut = document.getElementById('intl-confirmed-details');
      if (form) form.style.display = 'none';
      if (teamIdOut) teamIdOut.textContent = data.teamId || 'CONFIRMED';
      if (detailOut) {
        detailOut.textContent = `Squad "${data.teamName}" (${data.country}, ${data.teamSize} member${data.teamSize > 1 ? 's' : ''}, $${data.feeUsd} USD) is saved on the server for administrative verification.${data.emailDispatched ? ' A confirmation email has been sent to your inbox.' : ''}`;
      }
      if (successBox) successBox.classList.remove('hidden');
    } catch (_) {
      setAlert('Network error while connecting to the registration server. Please retry.', 'error');
      await loadCaptcha();
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = origHtml;
      }
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    const sizeSelect = document.getElementById('intlTeamSize');
    if (sizeSelect) {
      sizeSelect.addEventListener('change', updateIntlFeeSummary);
      updateIntlFeeSummary();
    }

    const proofInput = document.getElementById('intlPaymentProof');
    const proofStatus = document.getElementById('intl-proof-status');
    if (proofInput) {
      proofInput.addEventListener('change', async (evt) => {
        const file = evt.target.files && evt.target.files[0];
        if (!file) {
          proofDataUrl = '';
          if (proofStatus) proofStatus.textContent = '';
          return;
        }
        if (proofStatus) proofStatus.textContent = 'Optimizing screenshot...';
        proofDataUrl = await compressProofFile(file);
        if (proofStatus) {
          proofStatus.textContent = proofDataUrl
            ? `Attached: ${file.name}`
            : 'Invalid image file. Please select JPEG/PNG/WebP.';
        }
      });
    }

    const refreshBtn = document.getElementById('intl-captcha-refresh');
    if (refreshBtn) {
      refreshBtn.addEventListener('click', loadCaptcha);
    }

    const form = document.getElementById('intl-interest-form');
    if (form) {
      form.addEventListener('submit', handleInternationalSubmit);
    }

    loadCaptcha();
  });
})();
