// Chave usada no Local Storage
const STORAGE_KEY = 'cadastroFormData';

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('cadastroForm');
  const btnLimpar = document.getElementById('btnLimpar');

  // Carregar dados salvos (se existirem)
  restoreForm();

  // Salvar dados a cada alteração no formulário
  form.addEventListener('input', saveForm);

  // Tratamento do CEP
  const cepInput = document.getElementById('cep');
  const cepErro = document.getElementById('cep-erro');

  cepInput.addEventListener('input', (e) => {
    // Máscara simples: 00000-000
    const digits = e.target.value.replace(/\D/g, '').slice(0, 8);
    if (digits.length > 5) {
      e.target.value = `${digits.slice(0, 5)}-${digits.slice(5)}`;
    } else {
      e.target.value = digits;
    }

    // Limpa erro enquanto digita
    if (cepErro.textContent) cepErro.textContent = '';
  });

  cepInput.addEventListener('blur', async () => {
    const cep = getSanitizedCEP();
    if (cep.length === 8) {
      await fetchAndFillAddress(cep);
      saveForm(); // garante persistência após preenchimento automático
    } else if (cep.length > 0) {
      showCepError('CEP inválido. Informe 8 dígitos.');
      clearAddressFields();
    }
  });

  // Submissão (apenas para demonstrar; impede recarregar a página)
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const data = getFormData();
    console.log('Dados enviados:', data);
    alert('Dados enviados! Veja o console para detalhes.');
  });

  // Botão limpar: limpa formulário e Local Storage
  btnLimpar.addEventListener('click', () => {
    localStorage.removeItem(STORAGE_KEY);
    clearCepError();
    // também limpamos campos de endereço dependentes do CEP
    clearAddressFields();
  });

  // Se o formulário foi restaurado e há um CEP válido, opcionalmente
  // você pode reconsultar o ViaCEP se os campos de endereço estiverem vazios.
  const restoredCep = getSanitizedCEP();
  if (restoredCep.length === 8) {
    const hasEmptyAddress =
      !document.getElementById('logradouro').value &&
      !document.getElementById('bairro').value &&
      !document.getElementById('cidade').value &&
      !document.getElementById('estado').value;
    if (hasEmptyAddress) {
      fetchAndFillAddress(restoredCep).then(saveForm).catch(() => {});
    }
  }
});

function getSanitizedCEP() {
  const cepRaw = document.getElementById('cep').value || '';
  return cepRaw.replace(/\D/g, '').slice(0, 8);
}

function showCepError(msg) {
  const cepErro = document.getElementById('cep-erro');
  cepErro.textContent = msg;
}

function clearCepError() {
  const cepErro = document.getElementById('cep-erro');
  cepErro.textContent = '';
}

function clearAddressFields() {
  document.getElementById('logradouro').value = '';
  document.getElementById('bairro').value = '';
  document.getElementById('cidade').value = '';
  document.getElementById('estado').value = '';
}

async function fetchAndFillAddress(cep) {
  clearCepError();
  try {
    const url = `https://viacep.com.br/ws/${cep}/json/`;
    const resp = await fetch(url, { headers: { 'Accept': 'application/json' } });

    if (!resp.ok) {
      throw new Error(`Erro HTTP: ${resp.status}`);
    }

    const data = await resp.json();

    if (data.erro) {
      clearAddressFields();
      showCepError('CEP não encontrado.');
      return;
    }

    // Preenche os campos de endereço
    document.getElementById('logradouro').value = data.logradouro || '';
    document.getElementById('bairro').value = data.bairro || '';
    document.getElementById('cidade').value = data.localidade || '';
    document.getElementById('estado').value = data.uf || '';

  } catch (err) {
    console.error('Falha ao buscar CEP:', err);
    showCepError('Falha ao consultar o CEP. Tente novamente.');
    clearAddressFields();
  }
}

function getFormData() {
  const form = document.getElementById('cadastroForm');

  // Colete os valores pelos IDs para ter controle explícito
  const data = {
    nome: document.getElementById('nome').value || '',
    email: document.getElementById('email').value || '',
    telefone: document.getElementById('telefone').value || '',
    cep: document.getElementById('cep').value || '',
    logradouro: document.getElementById('logradouro').value || '',
    numero: document.getElementById('numero').value || '',
    complemento: document.getElementById('complemento').value || '',
    bairro: document.getElementById('bairro').value || '',
    cidade: document.getElementById('cidade').value || '',
    estado: document.getElementById('estado').value || '',
  };

  return data;
}

function saveForm() {
  try {
    const data = getFormData();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (e) {
    console.error('Erro ao salvar no Local Storage:', e);
  }
}

function restoreForm() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;

    const data = JSON.parse(raw);
    // Restaura cada campo se existir
    for (const [key, value] of Object.entries(data)) {
      const el = document.getElementById(key);
      if (el) el.value = value;
    }
  } catch (e) {
    console.error('Erro ao restaurar do Local Storage:', e);
  }
}
