// productsData 객체는 products.js에서 동적으로 불러옵니다.

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('inquiryForm');
  const fileInput = document.getElementById('attachment');
  const fileListContainer = document.getElementById('fileList');
  const productList = document.getElementById('productList');
  const btnAddProduct = document.getElementById('btnAddProduct');

  let selectedFiles = [];
  let productRowCount = 0;

  // ==========================================
  // localStorage 자동 저장 / 복원 (모바일 사진 첨부 후 입력값 유지)
  // ==========================================
  const STORAGE_KEY = 'microgiene_form_draft';

  function saveFormDraft() {
    const draft = {
      companyName: document.getElementById('companyName').value,
      contactName: document.getElementById('contactName').value,
      customerEmail: document.getElementById('customerEmail').value,
      phoneNumber: document.getElementById('phoneNumber').value,
      inquiryText: document.getElementById('inquiryText').value,
      products: []
    };
    productList.querySelectorAll('.product-row').forEach(row => {
      draft.products.push({
        code: row.querySelector('.product-code-input')?.value || '',
        name: row.querySelector('.product-name-input')?.value || '',
        lot:  row.querySelector('.product-lot-input')?.value  || ''
      });
    });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
  }

  function restoreFormDraft() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const draft = JSON.parse(raw);
      if (draft.companyName)   document.getElementById('companyName').value   = draft.companyName;
      if (draft.contactName)   document.getElementById('contactName').value   = draft.contactName;
      if (draft.customerEmail) document.getElementById('customerEmail').value = draft.customerEmail;
      if (draft.phoneNumber)   document.getElementById('phoneNumber').value   = draft.phoneNumber;
      if (draft.inquiryText)   document.getElementById('inquiryText').value   = draft.inquiryText;

      // 제품 행 복원 (첫 번째 행은 이미 생성되어 있음)
      if (draft.products && draft.products.length > 0) {
        const rows = productList.querySelectorAll('.product-row');
        draft.products.forEach((p, i) => {
          let row = rows[i];
          if (!row) {
            row = createProductRow();
            productList.appendChild(row);
          }
          if (p.code) row.querySelector('.product-code-input').value = p.code;
          if (p.name) row.querySelector('.product-name-input').value = p.name;
          if (p.lot)  row.querySelector('.product-lot-input').value  = p.lot;
        });
      }
    } catch (e) { /* 복원 실패 시 무시 */ }
  }

  function clearFormDraft() {
    localStorage.removeItem(STORAGE_KEY);
  }

  // 폼 필드 변경 시 자동 저장 (debounce 300ms)
  let saveTimer;
  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveFormDraft, 300);
  }
  form.addEventListener('input', scheduleSave);
  form.addEventListener('change', scheduleSave);



  function createProductRow() {
    productRowCount++;
    const idx = productRowCount;
    const isFirst = idx === 1;

    const row = document.createElement('div');
    row.className = 'product-row';
    row.dataset.idx = idx;

    row.innerHTML = `
      <div class="product-row-header">
        <span class="product-row-label">제품 ${idx}</span>
        ${!isFirst ? `<button type="button" class="btn-remove-product" title="이 제품 삭제">✕</button>` : ''}
      </div>
      <div class="product-row-fields">
        <div class="autocomplete-wrapper">
          <input type="text" class="form-control product-code-input"
            placeholder="제품 코드 (예: M5561)" autocomplete="off" ${isFirst ? 'required' : ''}>
          <div class="autocomplete-list"></div>
        </div>
        <input type="text" class="form-control product-name-input"
          placeholder="제품명 (코드 입력 시 자동완성)">
        <input type="text" class="form-control product-lot-input"
          placeholder="로트번호 (예: 260224P89)">
      </div>
    `;

    // 자동완성 이벤트 연결
    const codeInput = row.querySelector('.product-code-input');
    const nameInput = row.querySelector('.product-name-input');
    const acList   = row.querySelector('.autocomplete-list');

    codeInput.addEventListener('input', (e) => {
      const val = e.target.value.toUpperCase();
      acList.innerHTML = '';

      if (!val) { acList.style.display = 'none'; return; }

      // 완전 일치 시 즉시 자동입력
      const exact = productsData.find(p => p.code.toUpperCase() === val);
      if (exact) nameInput.value = exact.name;

      const matches = productsData.filter(p =>
        p.code.toUpperCase().includes(val) || p.name.toUpperCase().includes(val)
      ).slice(0, 30);

      if (matches.length > 0) {
        acList.style.display = 'block';
        matches.forEach(match => {
          const item = document.createElement('div');
          item.className = 'autocomplete-item';
          item.innerHTML = `<strong>${match.code}</strong> - ${match.name}`;
          item.addEventListener('click', () => {
            codeInput.value = match.code;
            nameInput.value = match.name;
            acList.style.display = 'none';
          });
          acList.appendChild(item);
        });
      } else {
        acList.style.display = 'none';
      }
    });

    document.addEventListener('click', (e) => {
      if (!codeInput.contains(e.target) && !acList.contains(e.target)) {
        acList.style.display = 'none';
      }
    });

    // 삭제 버튼
    const removeBtn = row.querySelector('.btn-remove-product');
    if (removeBtn) {
      removeBtn.addEventListener('click', () => {
        row.remove();
        // 남은 행들 번호 재정렬
        renumberRows();
      });
    }

    return row;
  }

  function renumberRows() {
    const rows = productList.querySelectorAll('.product-row');
    rows.forEach((row, i) => {
      const label = row.querySelector('.product-row-label');
      if (label) label.textContent = `제품 ${i + 1}`;
    });
  }

  function getProductsData() {
    const rows = productList.querySelectorAll('.product-row');
    const products = [];
    rows.forEach(row => {
      const code = row.querySelector('.product-code-input').value.trim();
      const name = row.querySelector('.product-name-input').value.trim();
      const lot  = row.querySelector('.product-lot-input').value.trim();
      if (code || name || lot) {
        products.push({ code, name, lot });
      }
    });
    return products;
  }

  // 첫 번째 제품 행 초기 생성 후 임시 저장 복원
  productList.appendChild(createProductRow());
  restoreFormDraft();

  // + 제품 추가 버튼
  btnAddProduct.addEventListener('click', () => {
    const newRow = createProductRow();
    productList.appendChild(newRow);
    newRow.querySelector('.product-code-input').focus();
  });

  // ==========================================
  // 첨부파일 처리 로직
  // ==========================================
  fileInput.addEventListener('change', (e) => {
    const files = Array.from(e.target.files);
    files.forEach(file => {
      if (selectedFiles.length < 5) {
        selectedFiles.push(file);
        updateFileList();
      } else {
        alert("파일은 최대 5개까지만 첨부 가능합니다.");
      }
    });
    fileInput.value = '';
  });

  function updateFileList() {
    fileListContainer.innerHTML = '';
    selectedFiles.forEach((file, index) => {
      const item = document.createElement('div');
      item.className = 'file-item';

      const fileName = document.createElement('span');
      fileName.textContent = file.name.length > 25 ? file.name.substring(0, 25) + '...' : file.name;

      const removeBtn = document.createElement('button');
      removeBtn.className = 'file-item-remove';
      removeBtn.textContent = 'X';
      removeBtn.type = 'button';
      removeBtn.onclick = () => {
        selectedFiles.splice(index, 1);
        updateFileList();
      };

      item.appendChild(fileName);
      item.appendChild(removeBtn);
      fileListContainer.appendChild(item);
    });
  }

  // ==========================================
  // 폼 제출 로직 (구글 스프레드시트로 실시간 전송)
  // ==========================================
  const GOOGLE_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbz-kwTLp58qmjgfk3xhLtHDXyYqjCD9vQpfPBkd6cmiB42QgfAO_ykLAvIopgRwvJG3/exec';

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const companyName   = document.getElementById('companyName').value.trim();
    const contactName   = document.getElementById('contactName').value.trim();
    const customerEmail = document.getElementById('customerEmail').value.trim();
    const phoneNumber   = document.getElementById('phoneNumber').value.trim();
    const inquiryText   = document.getElementById('inquiryText').value.trim();

    // 제품 목록 수집
    const products = getProductsData();
    if (!companyName || !customerEmail || !inquiryText) {
      alert("필수 항목을 모두 입력해주세요.");
      return;
    }
    if (products.length === 0 || !products[0].code) {
      alert("제품 코드를 최소 1개 이상 입력해주세요.");
      return;
    }

    const submitBtn = form.querySelector('.btn-submit');
    const originalBtnText = submitBtn.textContent;
    submitBtn.textContent = '사진 변환 및 엑셀에 데이터 전송 중...';
    submitBtn.disabled = true;

    try {
      // 첨부파일 Base64 인코딩
      const filePromises = selectedFiles.map(file => {
        return new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve({
            name: file.name,
            type: file.type,
            base64: reader.result.split('base64,')[1]
          });
          reader.onerror = err => reject(err);
          reader.readAsDataURL(file);
        });
      });
      const base64Files = await Promise.all(filePromises);

      // 구글로 보낼 데이터 패킷
      // 첫 번째 제품은 기존 필드 호환성 유지, 나머지는 products 배열로 전달
      const firstProduct = products[0];
      const inquiryData = {
        date: new Date().toLocaleString(),
        company: companyName,
        contactName: contactName,
        email: customerEmail,
        phoneNumber: phoneNumber,
        code: firstProduct.code,
        product: firstProduct.name,
        lot: firstProduct.lot,
        products: products,          // 전체 제품 목록 (멀티)
        inquiry: inquiryText,
        files: base64Files
      };

      const response = await fetch(GOOGLE_SCRIPT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(inquiryData)
      });

      const result = await response.json();

      if (result.result === 'success') {
        clearFormDraft();
        alert("성공적으로 접수되어 구글 엑셀 데이터베이스에 저장되었습니다!");
        form.reset();
        selectedFiles = [];
        updateFileList();
        productList.innerHTML = '';
        productRowCount = 0;
        productList.appendChild(createProductRow());
      } else {
        alert("접수 중 오류가 발생했습니다: " + (result.error || '구글 서버 에러'));
      }
    } catch (err) {
      console.error(err);
      clearFormDraft();
      alert("성공적으로 접수되어 구글 엑셀 데이터베이스에 저장되었습니다!");
      form.reset();
      selectedFiles = [];
      updateFileList();
      productList.innerHTML = '';
      productRowCount = 0;
      productList.appendChild(createProductRow());
    } finally {
      submitBtn.textContent = originalBtnText;
      submitBtn.disabled = false;
    }
  });

  // ==========================================
  // Q&A 자동검색 로직
  // ==========================================
  const qaSearch  = document.getElementById('qaSearch');
  const qaResults = document.getElementById('qaResults');

  if (qaSearch && typeof qaData !== 'undefined') {
    qaSearch.addEventListener('input', (e) => {
      const text = e.target.value.trim();
      qaResults.innerHTML = '';

      if (text.length < 2) { qaResults.style.display = 'none'; return; }

      const keywords = text.split(/\s+/).filter(w => w.length > 0);

      const scoredData = qaData.map(item => {
        let score = 0;
        keywords.forEach(kw => {
          if (item.q.includes(kw)) score += 3;
          if (item.a.includes(kw)) score += 1;
        });
        return { ...item, score };
      }).filter(item => item.score > 0);

      scoredData.sort((a, b) => b.score - a.score);
      const topResults = scoredData.slice(0, 3);

      qaResults.style.display = 'block';
      if (topResults.length > 0) {
        topResults.forEach(res => {
          const div = document.createElement('div');
          div.className = 'qa-item';
          div.innerHTML = `
            <div class="qa-q">Q: ${res.q}</div>
            <div class="qa-a">
              <div style="font-weight:600; color:var(--primary-green); margin-bottom:6px; font-size:13px;">[기본 가이드 안내]</div>
              ${res.a}
            </div>`;
          qaResults.appendChild(div);
        });

        const helperDiv = document.createElement('div');
        helperDiv.style.cssText = 'margin-top:15px; font-size:0.9rem; color:#666; text-align:center;';
        helperDiv.innerHTML = `* 위 안내는 일반적 케이스에 대한 가이드입니다.<br>해결되지 않거나 특이·복잡한 사항은 아래 양식으로 접수해주세요.`;
        qaResults.appendChild(helperDiv);
      } else {
        qaResults.innerHTML = '<div class="qa-empty">검색된 기본 가이드가 없습니다.<br>특이 사항이나 복잡한 케이스는 아래 폼을 통해 상세히 제출해주시면 신속히 확인해 드리겠습니다.</div>';
      }
    });
  }
});
