document.addEventListener("DOMContentLoaded", function () {
   // Lấy dữ liệu từ wp_localize_script
  if (!window.ProductConfig) {
    console.error("ProductConfig không tồn tại!");
    return;
  }

  const variations = window.ProductConfig.variations || [];
  const productId = window.ProductConfig.productId || window.ProductConfig.id;
  const productType = window.ProductConfig.productType || "simple";
  const isVariable = window.ProductConfig.isVariable === "1";
  const isSimple = window.ProductConfig.isSimple === "1";
  let selectedAttrs = {};

  const apiRoot = window.ProductConfig.apiRoot || "/wp-json/wc/store/v1/";
  const storeApiNonce = window.ProductConfig.storeApiNonce || window.ProductConfig.nonce || "";

  // Khởi tạo Swiper cho product gallery
  let galleryMain = null;
  let galleryThumbs = null;
  
  const galleryMainEl = document.querySelector('.product-gallery-main');
  const galleryThumbsEl = document.querySelector('.product-gallery-thumbs');
  
  if (galleryMainEl) {
    galleryThumbs = galleryThumbsEl ? new Swiper('.product-gallery-thumbs', {
      spaceBetween: 10,
      slidesPerView: 4,
      freeMode: true,
      watchSlidesProgress: true,
    }) : null;

    galleryMain = new Swiper('.product-gallery-main', {
      spaceBetween: 10,
      navigation: {
        nextEl: '.swiper-button-next',
        prevEl: '.swiper-button-prev',
      },
      thumbs: galleryThumbs ? {
        swiper: galleryThumbs
      } : null,
    });
  }

  const imageEl = document.querySelector(".product-gallery-main-image");
  const addToCartBtn = document.querySelector(
    ".product-render-right-bottom-add-to-cart-button"
  );

  // === Utility: tìm variation khớp ===
  function findMatchingVariation(attrs) {
    return variations.find((v) => {
      const va = v.attributes;
      return Object.keys(attrs).every((key) => va[key] === attrs[key]);
    });
  }

  function updateVariation() {
    // Chỉ cập nhật variation cho variable product
    if (!isVariable) return;

    const matched = findMatchingVariation(selectedAttrs);
    const newEl = document.querySelector(".product-render-right-top-price-new");
    const oldEl = document.querySelector(".product-render-right-top-price-old");
    const discountEl = document.querySelector(
      ".product-render-right-top-price-discount"
    );

    if (matched) {
      const price = matched.display_price || 0;
      const regular = matched.display_regular_price || price;

      // Hiển thị giá
      if (newEl) {
        newEl.textContent =
          price > 0 ? price.toLocaleString("vi-VN") + " VND" : "0 ₫";
      }

      if (regular > price && regular > 0) {
        if (oldEl) {
          oldEl.textContent = regular.toLocaleString("vi-VN") + " VND";
          oldEl.style.display = "block";
        }
        if (discountEl) {
          const discountPercent = Math.round(
            ((regular - price) / regular) * 100
          );
          discountEl.textContent = `-${discountPercent}%`;
          discountEl.style.display = "block";
        }
      } else {
        if (oldEl) {
          oldEl.textContent = "";
          oldEl.style.display = "none";
        }
        if (discountEl) {
          discountEl.textContent = "";
          discountEl.style.display = "none";
        }
      }

      // Cập nhật ảnh và ID biến thể
      if (matched.variation_id && galleryMain) {
        // Tìm slide có data-variation-id tương ứng
        const targetSlide = Array.from(galleryMain.slides).find(slide => {
          const varId = slide.getAttribute('data-variation-id');
          return varId && parseInt(varId) === matched.variation_id;
        });
        
        if (targetSlide) {
          // Tìm index của slide
          const slideIndex = Array.from(galleryMain.slides).indexOf(targetSlide);
          if (slideIndex !== -1) {
            // Slide đến ảnh của variation
            galleryMain.slideTo(slideIndex, 300);
          }
        } else if (matched.image?.src) {
          // Nếu không tìm thấy slide, cập nhật ảnh slide đầu tiên
          const firstSlide = galleryMain.slides[0];
          const firstImg = firstSlide?.querySelector('img');
          if (firstImg) {
            firstImg.src = matched.image.src;
            galleryMain.update();
          }
        }
      } else if (matched.image?.src && imageEl) {
        imageEl.src = matched.image.src;
      }
      
      if (addToCartBtn) {
        addToCartBtn.dataset.variationId = matched.variation_id;
      }
    } else {
      // Không tìm thấy variation phù hợp
      if (newEl) newEl.textContent = "0 ₫";
      if (oldEl) {
        oldEl.textContent = "";
        oldEl.style.display = "none";
      }
      if (discountEl) {
        discountEl.textContent = "";
        discountEl.style.display = "none";
      }
      if (addToCartBtn) {
        addToCartBtn.dataset.variationId = "";
      }
    }
  }

  // Xử lý click vào màu sắc
  const colorItems = document.querySelectorAll(
    ".product-render-right-color-item"
  );

  colorItems.forEach((item) => {
    item.addEventListener("click", function () {
      // Xóa class active từ tất cả các item trong cùng nhóm
      colorItems.forEach((colorItem) => {
        colorItem.classList.remove("active");
      });

      // Thêm class active cho item được click
      this.classList.add("active");
    });
  });

  // Xử lý click vào tình trạng máy
  const statusItems = document.querySelectorAll(
    ".product-render-right-status-list-item"
  );
  statusItems.forEach((item) => {
    item.addEventListener("click", function () {
      statusItems.forEach((el) => el.classList.remove("active"));
      this.classList.add("active");
      // Use data-status attribute (slug) instead of converting from textContent
      const statusSlug =
        this.dataset.status ||
        this.textContent.trim().toLowerCase().replace(/\s+/g, "-");
      selectedAttrs["attribute_pa_tinh-trang-may"] = statusSlug;
      updateVariation();
    });
  });

  // Xử lý click vào dung lượng
  const capacityItems = document.querySelectorAll(
    ".product-render-right-capacity-list-item"
  );
  capacityItems.forEach((item) => {
    item.addEventListener("click", function () {
      capacityItems.forEach((el) => el.classList.remove("active"));
      this.classList.add("active");
      // Use data-capacity attribute (slug) instead of converting from textContent
      const capacitySlug =
        this.dataset.capacity ||
        this.textContent.trim().toLowerCase().replace(/\s+/g, "-");
      selectedAttrs["attribute_pa_dung-luong"] = capacitySlug;
      updateVariation();
    });
  });

  // Khởi tạo selectedAttrs từ các option đã active khi trang load (cho variable product)
  if (isVariable && variations.length > 0) {
    const activeStatus = document.querySelector(
      ".product-render-right-status-list-item.active"
    );
    const activeCapacity = document.querySelector(
      ".product-render-right-capacity-list-item.active"
    );

    if (activeStatus) {
      // Use data-status attribute (slug) instead of converting from textContent
      const statusSlug =
        activeStatus.dataset.status ||
        activeStatus.textContent.trim().toLowerCase().replace(/\s+/g, "-");
      selectedAttrs["attribute_pa_tinh-trang-may"] = statusSlug;
    }

    if (activeCapacity) {
      // Use data-capacity attribute (slug) instead of converting from textContent
      const capacitySlug =
        activeCapacity.dataset.capacity ||
        activeCapacity.textContent.trim().toLowerCase().replace(/\s+/g, "-");
      selectedAttrs["attribute_pa_dung-luong"] = capacitySlug;
    }

    // Cập nhật giá và ảnh ngay khi load trang
    updateVariation();
  }

  // Xử lý tăng/giảm số lượng
  const quantityInput = document.querySelector(
    ".product-render-right-bottom-quantity-input"
  );
  const quantityMinus = document.querySelector(
    ".product-render-right-bottom-quantity-minus"
  );
  const quantityPlus = document.querySelector(
    ".product-render-right-bottom-quantity-plus"
  );

  // Kiểm tra các element có tồn tại không
  if (quantityInput && quantityMinus && quantityPlus) {
    // Lấy min và max từ input (nếu có)
    const min = parseInt(quantityInput.getAttribute("min")) || 1;
    const max = parseInt(quantityInput.getAttribute("max")) || Infinity;

    // Hàm validate và cập nhật giá trị
    function updateQuantity(newValue) {
      // Đảm bảo giá trị nằm trong khoảng min-max
      const validValue = Math.max(min, Math.min(max, newValue));
      quantityInput.value = validValue;

      // Disable/enable nút dựa trên giá trị
      quantityMinus.disabled = validValue <= min;
      quantityPlus.disabled = validValue >= max;
    }

    // Xử lý nút giảm số lượng
    quantityMinus.addEventListener("click", function () {
      const currentValue = parseInt(quantityInput.value) || min;
      if (currentValue > min) {
        updateQuantity(currentValue - 1);
      }
    });

    // Xử lý nút tăng số lượng
    quantityPlus.addEventListener("click", function () {
      const currentValue = parseInt(quantityInput.value) || min;
      if (currentValue < max) {
        updateQuantity(currentValue + 1);
      }
    });

    // Xử lý khi user nhập trực tiếp vào input
    quantityInput.addEventListener("change", function () {
      const inputValue = parseInt(this.value);
      if (isNaN(inputValue) || inputValue < min) {
        updateQuantity(min);
      } else if (inputValue > max) {
        updateQuantity(max);
      } else {
        updateQuantity(inputValue);
      }
    });

    // Xử lý khi user nhập (real-time validation)
    quantityInput.addEventListener("input", function () {
      const inputValue = parseInt(this.value);
      if (!isNaN(inputValue)) {
        quantityMinus.disabled = inputValue <= min;
        quantityPlus.disabled = inputValue >= max;
      }
    });

    addToCartBtn.addEventListener("click", async function () {
      const variationId = this.dataset.variationId;
      const quantityInput = document.querySelector(
        ".product-render-right-bottom-quantity-input"
      );
      const quantity = parseInt(quantityInput?.value) || 1;

      // Kiểm tra với variable product
      if (isVariable) {
        if (!variationId) {
          alert(
            "Vui lòng chọn đầy đủ các tùy chọn trước khi thêm vào giỏ hàng!"
          );
          return;
        }

        const matched = variations.find((v) => v.variation_id == variationId);
        if (!matched) {
          alert("Không tìm thấy biến thể phù hợp!");
          return;
        }
      }

      // Lấy màu sắc (nếu có)
      const colorItem = document.querySelector(
        ".product-render-right-color-item.active"
      );
      const colorName = colorItem
        ? colorItem.dataset.colorName || colorItem.textContent.trim()
        : "";
      const colorSlug = colorItem
        ? colorItem.dataset.colorSlug ||
          (colorName || "")
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/\s+/g, "-")
            .replace(/[^a-z0-9-]/g, "")
        : "";

      addToCartBtn.disabled = true;
      addToCartBtn.textContent = "Đang thêm...";

      const headers = {
        "Content-Type": "application/json",
      };

      if (storeApiNonce) {
        headers["X-WC-Store-API-Nonce"] = storeApiNonce;
        headers["Nonce"] = storeApiNonce;
      }

      // Chuẩn bị body request
      const requestBody = {
        id: productId,
        quantity,
      };

      // Chỉ thêm variation nếu là variable product
      if (isVariable && variationId) {
        const matched = variations.find((v) => v.variation_id == variationId);
        if (matched) {
          const variationAttrs = Object.entries(matched.attributes)
            .filter(([key, val]) => val)
            .map(([key, val]) => ({
              attribute: key,
              value: val,
            }));
          requestBody.variation = variationAttrs;
        }
      }

      // Thêm màu sắc vào cart_item_data nếu có
      if (colorName || colorSlug) {
        requestBody.cart_item_data = {
          color: colorName || colorSlug,
        };
        if (colorSlug) {
          requestBody.cart_item_data.color_slug = colorSlug;
        }
      }

      try {
        const res = await fetch(
          `${apiRoot.replace(/\/+$/, "")}/cart/add-item`,
          {
            method: "POST",
            headers,
            credentials: "include",
            body: JSON.stringify(requestBody),
          }
        );

        const data = await res.json();
        if (res.ok) {
          console.log("🛒 Cart updated:", data);
          alert("✅ Đã thêm vào giỏ hàng!");
        } else {
          console.error("Add to cart failed:", data);
          alert("❌ Lỗi thêm giỏ hàng: " + (data.message || "Không xác định"));
        }
      } catch (err) {
        console.error("Error:", err);
        alert("⚠️ Có lỗi khi thêm vào giỏ hàng!");
      }

      addToCartBtn.disabled = false;
      addToCartBtn.textContent = "Thêm vào giỏ hàng";
    });

    // Khởi tạo trạng thái ban đầu
    updateQuantity(parseInt(quantityInput.value) || min);
  }

  // Xử lý nút "Đặt hàng ngay"
  const orderNowBtn = document.querySelector(
    ".product-render-right-bottom-order-button"
  );
  if (orderNowBtn) {
    orderNowBtn.addEventListener("click", async function () {
      // Kiểm tra với variable product
      if (isVariable) {
        const variationId = addToCartBtn?.dataset.variationId;
        if (!variationId) {
          alert("Vui lòng chọn đầy đủ các tùy chọn trước khi đặt hàng!");
          return;
        }
      }

      // Thêm vào giỏ hàng trước
      const quantityInput = document.querySelector(
        ".product-render-right-bottom-quantity-input"
      );
      const quantity = parseInt(quantityInput?.value) || 1;

      // Lấy màu sắc (nếu có)
      const colorItem = document.querySelector(
        ".product-render-right-color-item.active"
      );
      const colorName = colorItem
        ? colorItem.dataset.colorName || colorItem.textContent.trim()
        : "";
      const colorSlug = colorItem
        ? colorItem.dataset.colorSlug ||
          (colorName || "")
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/\s+/g, "-")
            .replace(/[^a-z0-9-]/g, "")
        : "";

      const headers = {
        "Content-Type": "application/json",
      };

      if (storeApiNonce) {
        headers["X-WC-Store-API-Nonce"] = storeApiNonce;
        headers["Nonce"] = storeApiNonce;
      }

      // Chuẩn bị body request
      const requestBody = {
        id: productId,
        quantity,
      };

      // Chỉ thêm variation nếu là variable product
      if (isVariable && addToCartBtn?.dataset.variationId) {
        const matched = variations.find(
          (v) => v.variation_id == addToCartBtn.dataset.variationId
        );
        if (matched) {
          const variationAttrs = Object.entries(matched.attributes)
            .filter(([key, val]) => val)
            .map(([key, val]) => ({
              attribute: key,
              value: val,
            }));
          requestBody.variation = variationAttrs;
        }
      }

      // Thêm màu sắc vào cart_item_data nếu có
      if (colorName || colorSlug) {
        requestBody.cart_item_data = {
          color: colorName || colorSlug,
        };
        if (colorSlug) {
          requestBody.cart_item_data.color_slug = colorSlug;
        }
      }

      try {
        const res = await fetch(
          `${apiRoot.replace(/\/+$/, "")}/cart/add-item`,
          {
            method: "POST",
            headers,
            credentials: "include",
            body: JSON.stringify(requestBody),
          }
        );

        const data = await res.json();
        if (res.ok) {
          // Redirect đến checkout
          const checkoutUrl =
            (window.CartConfig && CartConfig.checkoutUrl) ||
            (window.BlankConfig && BlankConfig.checkoutUrl) ||
            "/checkout";
          window.location.href = checkoutUrl;
        } else {
          alert("❌ Lỗi thêm giỏ hàng: " + (data.message || "Không xác định"));
        }
      } catch (err) {
        console.error("Error:", err);
        alert("⚠️ Có lỗi khi thêm vào giỏ hàng!");
      }
    });
  }
});
