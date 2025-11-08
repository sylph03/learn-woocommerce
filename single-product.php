<?php get_header(); ?>

<?php
global $product;
// Nếu $product chưa phải object, thì lấy lại bằng ID
if (! $product || ! is_a($product, 'WC_Product')) {
  $product = wc_get_product(get_the_ID());
}

if (! $product) {
  echo '<p>Không tìm thấy sản phẩm.</p>';
  get_footer();
  exit;
}

// Kiểm tra loại sản phẩm
$is_variable = $product->is_type('variable');
$is_simple = $product->is_type('simple');

// Lấy giá sản phẩm
$regular_price = $product->get_regular_price();
$sale_price = $product->get_sale_price();
$display_price = $sale_price ? $sale_price : $regular_price;

// Lấy danh sách màu từ thuộc tính
$colors_raw = $product->get_attribute('pa_mau-sac'); // "Cam, Đỏ, Tím, Xanh đen"
$colors = !empty($colors_raw) ? array_map('trim', explode(',', $colors_raw)) : []; // ['Cam','Đỏ','Tím','Xanh đen']

// Lấy dung lượng và tình trạng máy từ thuộc tính (chỉ với variable product)
$variation_attributes = [];
$conditions = [];
$capacities = [];
$available_variations = [];

if ($is_variable) {
  /** @var WC_Product_Variable $product */
  $variation_attributes = $product->get_variation_attributes();
  
  // Get slugs from variation attributes
  $conditions_slugs = $variation_attributes['pa_tinh-trang-may'] ?? [];
  $capacities_slugs = $variation_attributes['pa_dung-luong'] ?? [];
  
  // Convert slugs to term names
  $conditions = blank_convert_slugs_to_term_names($conditions_slugs, 'pa_tinh-trang-may');
  $capacities = blank_convert_slugs_to_term_names($capacities_slugs, 'pa_dung-luong');
  
  $available_variations = $product->get_available_variations();
}

// Lấy ảnh sản phẩm
$product_images = [];
$variation_image_map = []; // Map variation_id => slide_index

if ($is_variable) {
  // Với variable product: lấy ảnh từ tất cả variations
  $variation_ids = $product->get_children();
  $seen_image_ids = [];
  
  foreach ($variation_ids as $variation_id) {
    $variation = wc_get_product($variation_id);
    if (!$variation) continue;
    
    $var_image_id = $variation->get_image_id();
    if ($var_image_id && !in_array($var_image_id, $seen_image_ids)) {
      $full_url = wp_get_attachment_image_url($var_image_id, 'full');
      $thumb_url = wp_get_attachment_image_url($var_image_id, 'woocommerce_thumbnail');
      
      if ($full_url) {
        $slide_index = count($product_images);
        $product_images[] = [
          'id' => $var_image_id,
          'full' => $full_url,
          'thumb' => $thumb_url ? $thumb_url : $full_url,
          'alt' => get_post_meta($var_image_id, '_wp_attachment_image_alt', true) ?: $variation->get_name(),
          'variation_id' => $variation_id,
        ];
        $variation_image_map[$variation_id] = $slide_index;
        $seen_image_ids[] = $var_image_id;
      }
    }
  }
  
  // Nếu không có ảnh variation, lấy ảnh chính của product
  if (empty($product_images)) {
    $main_image_id = $product->get_image_id();
    if ($main_image_id) {
      $full_url = wp_get_attachment_image_url($main_image_id, 'full');
      $thumb_url = wp_get_attachment_image_url($main_image_id, 'woocommerce_thumbnail');
      if ($full_url) {
        $product_images[] = [
          'id' => $main_image_id,
          'full' => $full_url,
          'thumb' => $thumb_url ? $thumb_url : $full_url,
          'alt' => get_post_meta($main_image_id, '_wp_attachment_image_alt', true) ?: get_the_title(),
        ];
      }
    }
  }
} else {
  // Với simple product: lấy ảnh chính + gallery
  $image_ids = [];
  if ($product->get_image_id()) {
    $image_ids[] = $product->get_image_id();
  }
  $gallery_ids = $product->get_gallery_image_ids();
  $image_ids = array_merge($image_ids, $gallery_ids);
  
  foreach ($image_ids as $img_id) {
    $full_url = wp_get_attachment_image_url($img_id, 'full');
    $thumb_url = wp_get_attachment_image_url($img_id, 'woocommerce_thumbnail');
    if ($full_url) {
      $product_images[] = [
        'id' => $img_id,
        'full' => $full_url,
        'thumb' => $thumb_url ? $thumb_url : $full_url,
        'alt' => get_post_meta($img_id, '_wp_attachment_image_alt', true) ?: get_the_title(),
      ];
    }
  }
}

// Nếu không có ảnh, dùng placeholder
if (empty($product_images)) {
  $product_images[] = [
    'id' => 0,
    'full' => wc_placeholder_img_src('full'),
    'thumb' => wc_placeholder_img_src('woocommerce_thumbnail'),
    'alt' => get_the_title(),
  ];
}
?>

<section class="overview-product">
  <div class="container">
    <div class="breadcrumbs">
    </div>
    <div class="product-render">
      <div class="product-render-left">
        <!-- Swiper main -->
        <div class="swiper product-gallery-main">
          <div class="swiper-wrapper">
            <?php foreach ($product_images as $index => $img): ?>
              <div class="swiper-slide" <?php echo isset($img['variation_id']) ? 'data-variation-id="' . esc_attr($img['variation_id']) . '"' : ''; ?>>
                <img
                  src="<?php echo esc_url($img['full']); ?>"
                  alt="<?php echo esc_attr($img['alt']); ?>"
                  class="product-gallery-main-image" />
              </div>
            <?php endforeach; ?>
          </div>
          <!-- Navigation buttons -->
          <div class="swiper-button-next"></div>
          <div class="swiper-button-prev"></div>
        </div>
        
        <!-- Swiper thumbs -->
        <?php if (count($product_images) > 1): ?>
        <div class="swiper product-gallery-thumbs">
          <div class="swiper-wrapper">
            <?php foreach ($product_images as $img): ?>
              <div class="swiper-slide" <?php echo isset($img['variation_id']) ? 'data-variation-id="' . esc_attr($img['variation_id']) . '"' : ''; ?>>
                <img
                  src="<?php echo esc_url($img['thumb']); ?>"
                  alt="<?php echo esc_attr($img['alt']); ?>"
                  class="product-gallery-thumb-image" />
              </div>
            <?php endforeach; ?>
          </div>
        </div>
        <?php endif; ?>
      </div>
      <div class="product-render-right">
        <div class="product-render-right-top">
          <p class="product-render-right-top-category">
            <?php
            // Lấy danh sách categories của sản phẩm
            $terms = get_the_terms(get_the_ID(), 'product_cat');
            if ($terms && !is_wp_error($terms)) {
              // Lấy category đầu tiên
              $category = reset($terms);
              echo esc_html($category->name);
            }
            ?>
          </p>
          <h2 class="product-render-right-top-title"><?php the_title(); ?></h2>
          <div class="product-render-right-top-price">
            <div class="product-render-right-top-price-new-old">
              <p class="product-render-right-top-price-new">
                <?php if ($is_simple && $display_price && $display_price > 0): ?>
                  <?php echo number_format($display_price, 0, ',', '.') . ' ₫'; ?>
                <?php else: ?>
                  0 ₫
                <?php endif; ?>
              </p>
              <p class="product-render-right-top-price-old" style="display: <?php echo ($is_simple && $sale_price && $regular_price > $sale_price) ? 'block' : 'none'; ?>;">
                <?php if ($is_simple && $sale_price && $regular_price > $sale_price && $regular_price > 0): ?>
                  <?php echo number_format($regular_price, 0, ',', '.') . ' ₫'; ?>
                <?php endif; ?>
              </p>
            </div>
            <p class="product-render-right-top-price-discount" style="display: <?php echo ($is_simple && $sale_price && $regular_price > $sale_price) ? 'block' : 'none'; ?>;">
              <?php if ($is_simple && $sale_price && $regular_price > $sale_price && $regular_price > 0): ?>
                <?php 
                $discount_percent = round((($regular_price - $sale_price) / $regular_price) * 100);
                echo '-' . $discount_percent . '%';
                ?>
              <?php endif; ?>
            </p>
          </div>
        </div>

        <div class="separator"></div>

        <div class="product-render-right-body">
          <?php if (!empty($colors)): ?>
          <div class="product-render-right-color">
            <p class="product-render-right-color-title">
              <?php echo wc_attribute_label('pa_mau-sac'); // "Màu sắc" 
              ?>
            </p>
            <div class="product-render-right-color-list">
              <?php foreach ($colors as $index => $color_name):
                // Tạo class màu theo tên (viết thường, bỏ dấu, thay khoảng trắng = "-")
                $color_class = 'color-' . sanitize_title($color_name);
                $active_class = $index === 0 ? 'active' : '';
              ?>
                <div class="product-render-right-color-item <?php echo esc_attr($active_class); ?>"
                     data-color-name="<?php echo esc_attr($color_name); ?>"
                     data-color-slug="<?php echo esc_attr(sanitize_title($color_name)); ?>">
                  <div class="product-render-right-color-item-color <?php echo esc_attr($color_class); ?>"></div>
                  <p class="product-render-right-color-item-name">
                    <?php echo esc_html($color_name); ?>
                  </p>
                </div>
              <?php endforeach; ?>
            </div>
          </div>
          <?php endif; ?>
          
          <?php if ($is_variable && (!empty($conditions) || !empty($capacities))): ?>
          <div class="product-render-right-row">
            <?php if (!empty($conditions)): ?>
            <div class="product-render-right-status">
              <p class="product-render-right-status-title">
                Tình trạng máy
              </p>
              <div class="product-render-right-status-list">
                <?php foreach ($conditions as $i => $status):
                  $active = $i === 0 ? 'active' : '';
                  $status_slug = $conditions_slugs[$i] ?? '';
                ?>
                  <span 
                    class="product-render-right-status-list-item <?php echo esc_attr($active); ?>"
                    data-status="<?php echo esc_attr($status_slug); ?>"
                  >
                    <?php echo esc_html($status); ?>
                  </span>
                <?php endforeach; ?>
              </div>
            </div>
            <?php endif; ?>
            
            <?php if (!empty($capacities)): ?>
            <div class="product-render-right-capacity">
              <p class="product-render-right-capacity-title">
                Dung lượng
              </p>
              <div class="product-render-right-capacity-list">
                <?php foreach ($capacities as $i => $capacity):
                  $active = $i === 0 ? 'active' : '';
                  $capacity_slug = $capacities_slugs[$i] ?? '';
                ?>
                  <span 
                    class="product-render-right-capacity-list-item <?php echo esc_attr($active); ?>"
                    data-capacity="<?php echo esc_attr($capacity_slug); ?>"
                  >
                    <?php echo esc_html($capacity); ?>
                  </span>
                <?php endforeach; ?>
              </div>
            </div>
            <?php endif; ?>
          </div>
          <?php endif; ?>
        </div>

        <div class="product-render-right-bottom">
          <div class="product-render-right-bottom-row">
            <div class="product-render-right-bottom-quantity">
              <button class="product-render-right-bottom-quantity-minus">
                -
              </button>
              <input class="product-render-right-bottom-quantity-input" type="number" value="1">
              <button class="product-render-right-bottom-quantity-plus">
                +
              </button>
            </div>
            <div class="product-render-right-bottom-add-to-cart">
              <button class="product-render-right-bottom-add-to-cart-button" data-product-id="<?php echo esc_attr($product->get_id()); ?>">
                Thêm vào giỏ hàng
              </button>
            </div>
          </div>
          <button class="product-render-right-bottom-order-button">
            <div class="product-render-right-bottom-order">
              Đặt hàng ngay
            </div>
          </button>
        </div>
      </div>
    </div>
  </div>
</section>


<?php get_footer(); ?>