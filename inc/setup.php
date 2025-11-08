<?php
if (!defined('ABSPATH')) exit;

/**
 * Kích hoạt hỗ trợ WooCommerce và các tính năng theme
 */
add_action('after_setup_theme', function () {
    add_theme_support('woocommerce');
    add_theme_support('post-thumbnails');
    add_theme_support('title-tag');
    add_theme_support('custom-logo');
    add_theme_support('automatic-feed-links');
});

// Include WooCommerce hooks
require_once get_template_directory() . '/inc/wc-hooks.php';