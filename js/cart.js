document.addEventListener("DOMContentLoaded", () => {
  CartPage.init();
});

const CartPage = (() => {
  const config = window.CartConfig || {};
  const apiRoot = (
    config.apiRoot ||
    window.storeApiRoot ||
    "/wp-json/wc/store/v1/"
  ).replace(/\/+$|$/, "/");
  const nonce = config.nonce || window.storeApiNonce || "";
  const checkoutUrl = config.checkoutUrl || "/checkout";

  const selectors = {
    state: "#cart-state",
    error: "#cart-error",
    itemsBody: "#cart-items",
    bottom: "#cart-bottom",
  };

  const getEl = (selector) => document.querySelector(selector);

  function setState(state) {
    const stateEl = getEl(selectors.state);
    const errEl = getEl(selectors.error);

    if (stateEl) stateEl.style.display = state === "loading" ? "block" : "none";
    if (errEl && state !== "error") errEl.style.display = "none";
  }

  function showError(message) {
    const errEl = getEl(selectors.error);
    if (!errEl) return;
    errEl.textContent = message;
    errEl.style.display = "block";
    setState("error");
  }

  const buildHeaders = () => {
    const headers = { "Content-Type": "application/json" };
    if (nonce) {
      headers["X-WC-Store-API-Nonce"] = nonce;
      headers["Nonce"] = nonce;
    }
    return headers;
  };

  const parseAmount = (value) => {
    if (value === null || value === undefined) return 0;
    if (typeof value === "number") return value;
    if (typeof value === "string") {
      const numeric = Number(value);
      return Number.isFinite(numeric) ? numeric : 0;
    }
    if (typeof value === "object") {
      if ("value" in value) return parseAmount(value.value);
      if ("amount" in value) return parseAmount(value.amount);
      if ("price" in value) return parseAmount(value.price);
      if ("formatted" in value) {
        const numeric = Number(
          String(value.formatted)
            .replace(/[^0-9.,-]/g, "")
            .replace(",", ".")
        );
        return Number.isFinite(numeric) ? numeric : 0;
      }
    }
    return 0;
  };

  const formatMoney = (value) => {
    const numeric = parseAmount(value);
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(numeric);
  };

  // Map attribute slugs to Vietnamese labels
  const ATTRIBUTE_LABELS = {
    "attribute_pa_dung-luong": "Dung lượng",
    "attribute_pa_tinh-trang-may": "Tình trạng máy",
    "pa_dung-luong": "Dung lượng",
    "pa_tinh-trang-may": "Tình trạng máy",
    "dung-luong": "Dung lượng",
    "tinh-trang-may": "Tình trạng máy",
  };

  // Format variation text to Vietnamese
  const formatVariationText = (variations) => {
    if (!variations || !Array.isArray(variations) || variations.length === 0)
      return "";

    return variations
      .map((v) => {
        const attr = v.attribute || "";
        const value = v.value || "";

        // Get label from map or use attribute name
        let label = ATTRIBUTE_LABELS[attr] || attr;

        // Remove 'attribute_' prefix if present
        if (label.startsWith("attribute_")) {
          label = label.replace("attribute_", "");
        }

        // Remove 'pa_' prefix if present
        if (label.startsWith("pa_")) {
          label = label.replace("pa_", "");
        }

        // Capitalize first letter
        label =
          label.charAt(0).toUpperCase() + label.slice(1).replace(/-/g, " ");

        return `${label}: ${value}`;
      })
      .join(", ");
  };

  async function loadCart() {
    setState("loading");
    try {
      const res = await fetch(`${apiRoot}cart`, {
        credentials: "include",
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err?.message || "Không tải được giỏ hàng");
      }

      const cart = await res.json();
      renderCart(cart);
      setState(cart.items && cart.items.length ? "success" : "empty");
    } catch (error) {
      console.error("Load cart error:", error);
      showError(error.message);
    }
  }

  function renderCart(cart) {
    const itemsBody = getEl(selectors.itemsBody);
    const bottom = getEl(selectors.bottom);
    if (!itemsBody || !bottom) return;

    if (!cart.items || !cart.items.length) {
      itemsBody.innerHTML = "";
      bottom.innerHTML = "<p>Giỏ hàng trống.</p>";
      return;
    }

    console.log(cart.items);

    itemsBody.innerHTML = cart.items
      .map((item) => {
        // Escape HTML để tránh XSS
        const escapeHtml = (text) => {
          const div = document.createElement("div");
          div.textContent = text;
          return div.innerHTML;
        };

        const itemName = escapeHtml(item.name || "");
        const variationText = formatVariationText(item.variation);
        const variationHtml = variationText
          ? `<div class="cart-variation">${escapeHtml(variationText)}</div>`
          : "";

        // Lấy màu sắc từ item_data
        const colorEntry = Array.isArray(item.item_data)
          ? item.item_data.find((d) =>
              /màu|color/i.test(String(d.key || d.name || ""))
            )
          : null;
        const colorValue = colorEntry?.value || colorEntry?.display || "";
        const colorHtml = colorValue
          ? `<div class="cart-color">Màu: ${escapeHtml(colorValue)}</div>`
          : "";

        const imageHtml = item.images?.[0]?.src
          ? `<img src="${escapeHtml(item.images[0].src)}" alt="${itemName}" />`
          : "";

        const price = formatMoney(
          item.prices?.price ?? item.prices?.line_price ?? 0
        );
        const lineTotal = formatMoney(
          item.totals?.line_total ?? item.prices?.line_price ?? 0
        );
        const quantity = item.quantity || 1;
        const itemKey = escapeHtml(item.key || "");

        return `
      <tr data-key="${itemKey}">
        <td class="cart-product">
          ${imageHtml}
          <div>
            <strong>${itemName}</strong>
            ${variationHtml}
            ${colorHtml}
          </div>
        </td>
        <td>${price}</td>
        <td>
          <input type="number" min="1" value="${quantity}" data-key="${itemKey}" class="cart-qty-input" />
        </td>
        <td>${lineTotal}</td>
        <td><button class="cart-remove" data-key="${itemKey}">Xóa</button></td>
      </tr>
    `;
      })
      .join("");

    bottom.innerHTML = `
      <div class="cart-total">
        <p>Tạm tính: ${formatMoney(cart.totals?.total_items)}</p>
        <p>Giảm giá: ${formatMoney(cart.totals?.total_discount)}</p>
        <p><strong>Tổng: ${formatMoney(cart.totals?.total_price)}</strong></p>
        <a href="${checkoutUrl}" class="btn-checkout">Thanh toán</a>
      </div>
    `;

    attachRowEvents();
  }

  function attachRowEvents() {
    document.querySelectorAll(".cart-qty-input").forEach((input) => {
      // Validate on input
      input.addEventListener("input", (event) => {
        const value = parseInt(event.target.value, 10);
        const min = parseInt(event.target.getAttribute("min")) || 1;

        if (isNaN(value) || value < min) {
          event.target.value = min;
        }
      });

      // Update on change
      input.addEventListener("change", (event) => {
        const key = event.target.dataset.key;
        let value = parseInt(event.target.value, 10);
        const min = parseInt(event.target.getAttribute("min")) || 1;

        if (!key) return;

        // Validate value
        if (isNaN(value) || value < min) {
          value = min;
          event.target.value = value;
        }

        updateCartItem(key, value);
      });
    });

    document.querySelectorAll(".cart-remove").forEach((btn) => {
      btn.addEventListener("click", (event) => {
        const key = event.target.dataset.key;
        if (!key) return;

        // Confirm before removing
        if (confirm("Bạn có chắc chắn muốn xóa sản phẩm này khỏi giỏ hàng?")) {
          removeCartItem(key);
        }
      });
    });
  }

  async function updateCartItem(key, quantity) {
    setState("loading");
    try {
      const res = await fetch(`${apiRoot}cart/update-item`, {
        method: "POST",
        headers: buildHeaders(),
        credentials: "include",
        body: JSON.stringify({ key, quantity }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err?.message || "Không cập nhật được sản phẩm");
      }

      const cart = await res.json();
      renderCart(cart);
      setState("success");
    } catch (error) {
      console.error("Update item error:", error);
      showError(error.message);
    }
  }

  async function removeCartItem(key) {
    setState("loading");
    try {
      const res = await fetch(`${apiRoot}cart/remove-item`, {
        method: "POST",
        headers: buildHeaders(),
        credentials: "include",
        body: JSON.stringify({ key }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err?.message || "Không xóa được sản phẩm");
      }

      const cart = await res.json();
      renderCart(cart);
      setState("success");
    } catch (error) {
      console.error("Remove item error:", error);
      showError(error.message);
    }
  }

  return {
    init() {
      loadCart();
    },
  };
})();
