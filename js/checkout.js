document.addEventListener('DOMContentLoaded', () => {
  CheckoutPage.init();
});

const CheckoutPage = (() => {
  const config = window.CheckoutConfig || {};
  const apiRoot = (config.apiRoot || window.storeApiRoot || '/wp-json/wc/store/v1/').replace(/\/+$|$/, '/');
  const nonce = config.nonce || window.storeApiNonce || '';
  const countries = config.countries || {};
  const states = config.states || {};
  const defaultCountry = config.defaultCountry || 'VN';
  const defaultState = config.defaultState || '';

  const selectors = {
    form: '#checkout-form',
    alert: '#checkout-alert',
    summary: '#checkout-summary',
    submitBtn: '#checkout-submit',
  };

  const getEl = (selector) => document.querySelector(selector);

  const buildHeaders = () => {
    const headers = { 'Content-Type': 'application/json' };
    if (nonce) {
      headers['X-WC-Store-API-Nonce'] = nonce;
      headers['Nonce'] = nonce;
    }
    return headers;
  };

  const parseAmount = (value) => {
    if (value === null || value === undefined) return 0;
    if (typeof value === 'number') return value;
    if (typeof value === 'string') {
      const numeric = Number(value);
      return Number.isFinite(numeric) ? numeric : 0;
    }
    if (typeof value === 'object') {
      if ('value' in value) return parseAmount(value.value);
      if ('amount' in value) return parseAmount(value.amount);
      if ('price' in value) return parseAmount(value.price);
      if ('formatted' in value) {
        const numeric = Number(String(value.formatted).replace(/[^0-9.,-]/g, '').replace(',', '.'));
        return Number.isFinite(numeric) ? numeric : 0;
      }
    }
    return 0;
  };

  const formatMoney = (value) => {
    const numeric = parseAmount(value);
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(numeric);
  };

  // Map attribute slugs to Vietnamese labels
  const ATTRIBUTE_LABELS = {
    'attribute_pa_dung-luong': 'Dung lượng',
    'attribute_pa_tinh-trang-may': 'Tình trạng máy',
    'pa_dung-luong': 'Dung lượng',
    'pa_tinh-trang-may': 'Tình trạng máy',
    'dung-luong': 'Dung lượng',
    'tinh-trang-may': 'Tình trạng máy',
  };

  // Format variation text to Vietnamese
  const formatVariationText = (variations) => {
    if (!variations || !Array.isArray(variations) || variations.length === 0) return '';
    
    return variations
      .map((v) => {
        const attr = v.attribute || '';
        const value = v.value || '';
        
        // Get label from map or use attribute name
        let label = ATTRIBUTE_LABELS[attr] || attr;
        
        // Remove 'attribute_' prefix if present
        if (label.startsWith('attribute_')) {
          label = label.replace('attribute_', '');
        }
        
        // Remove 'pa_' prefix if present
        if (label.startsWith('pa_')) {
          label = label.replace('pa_', '');
        }
        
        // Capitalize first letter
        label = label.charAt(0).toUpperCase() + label.slice(1).replace(/-/g, ' ');
        
        return `${label}: ${value}`;
      })
      .join(', ');
  };

  function showAlert(type, message) {
    const alertEl = getEl(selectors.alert);
    if (!alertEl) return;
    alertEl.className = `checkout-alert ${type}`;
    alertEl.textContent = message;
    alertEl.style.display = 'block';
  }

  function hideAlert() {
    const alertEl = getEl(selectors.alert);
    if (alertEl) alertEl.style.display = 'none';
  }

  async function loadCartSummary() {
    const summaryEl = getEl(selectors.summary);
    if (!summaryEl) return;

    summaryEl.innerHTML = '<p>Đang tải đơn hàng...</p>';
    try {
      const res = await fetch(`${apiRoot}cart`, { credentials: 'include' });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err?.message || 'Không tải được giỏ hàng');
      }

      const cart = await res.json();
      if (!cart.items || !cart.items.length) {
        summaryEl.innerHTML = '<p>Giỏ hàng của bạn đang trống.</p>';
        return;
      }

      const itemsHtml = cart.items
        .map((item) => {
          // Escape HTML để tránh XSS
          const escapeHtml = (text) => {
            const div = document.createElement('div');
            div.textContent = text;
            return div.innerHTML;
          };
          
          const itemName = escapeHtml(item.name || '');
          const variationText = formatVariationText(item.variation);
          const variationHtml = variationText ? `<div class="checkout-summary-meta">${escapeHtml(variationText)}</div>` : '';
          
          // Lấy màu sắc từ item_data (Store API) hoặc cart_item_data
          const colorEntry = Array.isArray(item.item_data)
            ? item.item_data.find(d => /màu|color/i.test(String(d.key || d.name || '')))
            : null;
          const colorValue = colorEntry?.value || colorEntry?.display || item.cart_item_data?.color || '';
          const colorHtml = colorValue ? `<div class="checkout-summary-meta">Màu: ${escapeHtml(colorValue)}</div>` : '';
          
          const imageHtml = item.images?.[0]?.src
            ? `<img src="${escapeHtml(item.images[0].src)}" alt="${itemName}" class="checkout-summary-thumb" />`
            : '';
          
          const lineTotal = formatMoney(item.totals?.line_total ?? item.prices?.line_price ?? 0);
          const quantity = item.quantity || 1;

          return `
            <div class="checkout-summary-item">
              <div class="checkout-summary-item-info">
                ${imageHtml}
                <div>
                  <div class="checkout-summary-name">${itemName}</div>
                  ${variationHtml}
                  ${colorHtml}
                  <div class="checkout-summary-meta">Số lượng: ${quantity}</div>
                </div>
              </div>
              <div class="checkout-summary-price">${lineTotal}</div>
            </div>
          `;
        })
        .join('');

      const totals = cart.totals || {};
      const subtotal = totals.total_items ?? totals.items_total ?? totals.subtotal ?? 0;
      const discount = totals.total_discount ?? totals.discount_total ?? 0;
      const shipping = totals.total_shipping ?? totals.shipping_total ?? 0;
      const total = totals.total_price ?? totals.total ?? 0;

      summaryEl.innerHTML = `
        <div class="checkout-summary-list">
          ${itemsHtml}
          <div class="checkout-summary-divider"></div>
          <div class="checkout-summary-row"><span>Tạm tính</span><span>${formatMoney(subtotal)}</span></div>
          <div class="checkout-summary-row"><span>Giảm giá</span><span>${formatMoney(discount)}</span></div>
          <div class="checkout-summary-row"><span>Phí vận chuyển</span><span>${formatMoney(shipping)}</span></div>
          <div class="checkout-summary-total"><span>Tổng</span><span>${formatMoney(total)}</span></div>
        </div>
      `;
    } catch (error) {
      console.error('Checkout summary error:', error);
      summaryEl.innerHTML = `<p class="checkout-summary-error">${error.message}</p>`;
    }
  }

  function populateCountryOptions() {
    const countrySelect = document.getElementById('billing_country');
    if (!countrySelect) return;

    const options = Object.entries(countries).map(([code, name]) => {
      // Escape HTML để tránh XSS
      const div = document.createElement('div');
      div.textContent = name;
      const escapedName = div.innerHTML;
      return `<option value="${code}">${escapedName}</option>`;
    });
    countrySelect.innerHTML = options.join('');
    countrySelect.value = defaultCountry;

    updateStateOptions(defaultCountry);
  }

  function updateStateOptions(countryCode) {
    const stateSelect = document.getElementById('billing_state');
    if (!stateSelect) return;

    // Tìm field container để ẩn/hiện
    const stateField = document.querySelector('[for="billing_state"]')?.closest('.checkout-field') 
                       || stateSelect.closest('.checkout-field');

    const stateList = states[countryCode] || {};
    const options = Object.entries(stateList).map(([code, name]) => {
      // Escape HTML để tránh XSS
      const div = document.createElement('div');
      div.textContent = name;
      const escapedName = div.innerHTML;
      return `<option value="${code}">${escapedName}</option>`;
    });

    if (options.length) {
      stateSelect.innerHTML = options.join('');
      stateSelect.disabled = false;
      stateSelect.value = defaultState || Object.keys(stateList)[0] || '';
      // Hiển thị field nếu đã ẩn
      if (stateField) stateField.style.display = '';
    } else {
      stateSelect.innerHTML = '';
      stateSelect.disabled = true;
      // Ẩn field nếu không có states (như VN)
      if (stateField) stateField.style.display = 'none';
    }
  }

  function collectFormData() {
    const form = getEl(selectors.form);
    if (!form) return null;

    const formData = new FormData(form);
    const getValue = (name) => formData.get(name) || '';

    const billing = {
      first_name: getValue('billing_first_name'),
      last_name: getValue('billing_last_name'),
      address_1: getValue('billing_address_1'),
      address_2: getValue('billing_address_2'),
      city: getValue('billing_city'),
      state: getValue('billing_state'),
      postcode: getValue('billing_postcode'),
      country: getValue('billing_country') || defaultCountry,
      email: getValue('billing_email'),
      phone: getValue('billing_phone'),
    };

    const shippingSame = formData.get('shipping_same') === 'on';
    const shipping = shippingSame
      ? { ...billing }
      : {
          first_name: getValue('shipping_first_name') || billing.first_name,
          last_name: getValue('shipping_last_name') || billing.last_name,
          address_1: getValue('shipping_address_1') || billing.address_1,
          address_2: getValue('shipping_address_2') || billing.address_2,
          city: getValue('shipping_city') || billing.city,
          state: getValue('shipping_state') || billing.state,
          postcode: getValue('shipping_postcode') || billing.postcode,
          country: getValue('shipping_country') || billing.country,
          email: getValue('shipping_email') || billing.email,
          phone: getValue('shipping_phone') || billing.phone,
        };

    return {
      billing,
      shipping,
      customer_note: getValue('order_note'),
      payment_method: getValue('payment_method') || 'cod',
      payment_data: {},
    };
  }

  // Validate form data
  function validateFormData(data) {
    if (!data) return 'Không thể lấy dữ liệu form';
    
    // Validate email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (data.billing.email && !emailRegex.test(data.billing.email)) {
      return 'Email không hợp lệ';
    }
    
    // Validate phone (basic check - chỉ số và dấu +)
    const phoneRegex = /^[\d\s\+\-\(\)]+$/;
    if (data.billing.phone && !phoneRegex.test(data.billing.phone)) {
      return 'Số điện thoại không hợp lệ';
    }
    
    // Validate required fields
    if (!data.billing.first_name || !data.billing.last_name) {
      return 'Vui lòng điền đầy đủ họ và tên';
    }
    
    if (!data.billing.address_1 || !data.billing.city) {
      return 'Vui lòng điền đầy đủ địa chỉ';
    }
    
    if (!data.billing.email || !data.billing.phone) {
      return 'Vui lòng điền đầy đủ email và số điện thoại';
    }
    
    return null; // No errors
  }

  async function submitOrder(event) {
    event.preventDefault();
    hideAlert();

    const submitBtn = getEl(selectors.submitBtn);
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Đang xử lý...';
    }

    try {
      const data = collectFormData();
      
      // Validate form data
      const validationError = validateFormData(data);
      if (validationError) {
        throw new Error(validationError);
      }

      const res = await fetch(`${apiRoot}checkout`, {
        method: 'POST',
        headers: buildHeaders(),
        credentials: 'include',
        body: JSON.stringify({
          billing_address: data.billing,
          shipping_address: data.shipping,
          payment_method: data.payment_method,
          payment_data: data.payment_data,
          customer_note: data.customer_note,
        }),
      });

      const responseData = await res.json();
      if (!res.ok) {
        // Xử lý lỗi từ API
        let message = responseData?.message || 'Đặt hàng thất bại. Vui lòng thử lại.';
        
        // Nếu có lỗi chi tiết từ API
        if (responseData.data && responseData.data.errors) {
          const errorMessages = Object.values(responseData.data.errors)
            .flat()
            .map(err => typeof err === 'string' ? err : err.message || 'Lỗi không xác định')
            .join(', ');
          if (errorMessages) message = errorMessages;
        }
        
        throw new Error(message);
      }

      showAlert('success', 'Đặt hàng thành công!');

      // Redirect sau 1 giây để user thấy thông báo
      setTimeout(() => {
        if (responseData.order?.permalink) {
          window.location.href = responseData.order.permalink;
        } else if (responseData.redirect_url) {
          window.location.href = responseData.redirect_url;
        }
      }, 1000);
    } catch (error) {
      console.error('Checkout error:', error);
      showAlert('error', error.message);
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Đặt hàng';
      }
    }
  }

  function bindEvents() {
    const form = getEl(selectors.form);
    if (form) {
      form.addEventListener('submit', submitOrder);
    }

    const countrySelect = document.getElementById('billing_country');
    if (countrySelect) {
      countrySelect.addEventListener('change', (event) => {
        updateStateOptions(event.target.value);
      });
    }
  }

  return {
    init() {
      populateCountryOptions();
      bindEvents();
      loadCartSummary();
    },
  };
})();

