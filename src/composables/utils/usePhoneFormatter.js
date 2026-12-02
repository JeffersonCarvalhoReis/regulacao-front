export function usePhoneFormatter () {
  const formatPhone = phone => {
    // Só números, sem zeros à esquerda (o DDD não começa com 0)
    phone = String(phone ?? '').replace(/\D/g, '').replace(/^0+/, '');

    // Campo vazio fica vazio (antes sobrava um "(" solto)
    if (!phone) return '';

    if (phone.length <= 2) {
      return `(${phone}`;
    } else if (phone.length <= 6) {
      return `(${phone.substring(0, 2)}) ${phone.substring(2)}`;
    } else if (phone.length <= 10) {
      return `(${phone.substring(0, 2)}) ${phone.substring(2, 6)}-${phone.substring(6)}`;
    } else {
      return `(${phone.substring(0, 2)}) ${phone.substring(2, 7)}-${phone.substring(7, 11)}`;
    }

  };

  return { formatPhone };
}
