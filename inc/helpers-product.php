<?php
if (!defined('ABSPATH')) exit;

/**
 * Lấy danh sách term name từ attribute (có thể variations hoặc không)
 * Trả về mảng ['Cam', 'Đỏ', 'Tím'] thay vì slug
 */
function blank_get_product_attribute_terms($product, $taxonomy) {
    if (! $product instanceof WC_Product) return [];

    // Nếu là product variations
    if ($product->is_type('variable')) {
        $variation_attributes = $product->get_variation_attributes();
        if (isset($variation_attributes[$taxonomy])) {
            return array_map('trim', $variation_attributes[$taxonomy]);
        }
    }

    // Nếu là simple product hoặc custom attribute
    $raw = $product->get_attribute($taxonomy);
    if (empty($raw)) return [];

    return array_map('trim', explode(',', $raw));
}

/**
 * Chuyển tên màu sang class CSS
 */
function blank_color_to_class($color_name) {
    return 'color-' . sanitize_title($color_name);
}

/**
 * Render attribute (ví dụ màu sắc, dung lượng, tình trạng)
 */
function blank_render_attribute_list($title, $items, $type = 'color') {
    if (empty($items)) return;

    echo '<div class="product-attr product-attr-' . esc_attr($type) . '">';
    echo '<p class="product-attr-title">' . esc_html($title) . '</p>';
    echo '<div class="product-attr-list">';

    foreach ($items as $i => $item) {
        $active = $i === 0 ? 'active' : '';
        if ($type === 'color') {
            $color_class = blank_color_to_class($item);
            echo '<div class="product-color-item ' . esc_attr($active) . '">';
            echo '<div class="product-color-item-color ' . esc_attr($color_class) . '"></div>';
            echo '<p class="product-color-item-name">' . esc_html($item) . '</p>';
            echo '</div>';
        } else {
            echo '<span class="product-attr-item ' . esc_attr($active) . '">' . esc_html($item) . '</span>';
        }
    }

    echo '</div></div>';
}

/**
 * Convert variation attribute slugs to term names
 * 
 * @param array  $slugs    Array of slugs (e.g., ['cu-85', 'luot-99'])
 * @param string $taxonomy Taxonomy name (e.g., 'pa_tinh-trang-may')
 * @return array Array of term names (e.g., ['Cũ 85%', 'Lướt 99%'])
 */
function blank_convert_slugs_to_term_names($slugs, $taxonomy) {
    if (empty($slugs) || !is_array($slugs)) {
        return [];
    }

    $term_names = [];
    
    foreach ($slugs as $slug) {
        // Try to get term by slug
        $term = get_term_by('slug', $slug, $taxonomy);
        
        if ($term && !is_wp_error($term)) {
            // Use term name if found
            $term_names[] = $term->name;
        } else {
            // Fallback to slug if term not found
            $term_names[] = $slug;
        }
    }
    
    return $term_names;
}