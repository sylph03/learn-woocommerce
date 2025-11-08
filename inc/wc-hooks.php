<?php
if (!defined('ABSPATH')) exit;

/**
 * WooCommerce Hooks
 * Xử lý hiển thị và lưu trữ dữ liệu tùy chỉnh (màu sắc) trong cart và order
 */

// Đảm bảo cart_item_data từ Store API request được truyền đúng cách
add_filter('woocommerce_store_api_add_to_cart_data', function ($add_to_cart_data, $request) {
  // Lấy cart_item_data từ request (WP_REST_Request object)
  if (is_object($request) && method_exists($request, 'get_param')) {
    $cart_item_data = $request->get_param('cart_item_data');
    if (!empty($cart_item_data) && is_array($cart_item_data)) {
      $add_to_cart_data['cart_item_data'] = $cart_item_data;
    }
  }
  return $add_to_cart_data;
}, 10, 2);

// Hiển thị màu sắc trong cart item data
add_filter('woocommerce_get_item_data', function ($item_data, $cart_item) {
  $color = $cart_item['color'] ?? $cart_item['color_slug'] ?? '';
  if (!empty($color)) {
    $item_data[] = [
      'key'     => __('Màu', 'blank-woocommerce'),
      'value'   => wc_clean($color),
      'display' => wc_clean($color),
    ];
  }
  return $item_data;
}, 10, 2);

// Lưu màu sắc vào order item meta khi checkout
add_action('woocommerce_checkout_create_order_line_item', function ($item, $cart_item_key, $values) {
  $color = $values['color'] ?? $values['color_slug'] ?? '';
  if (!empty($color)) {
    $item->add_meta_data(__('Màu', 'blank-woocommerce'), wc_clean($color), true);
  }
}, 10, 3);
