<?php
if (!defined('ABSPATH')) exit;

/**
 * Nạp CSS, JS và truyền dữ liệu ra JS
 */
add_action('wp_enqueue_scripts', function () {
    $ver = wp_get_theme()->get('Version'); // hoặc time() khi dev
    $store_api_nonce = wp_create_nonce('wc_store_api');

    // --- CSS & JS chung ---
    wp_enqueue_style(
        'blank-style',
        get_stylesheet_uri(),
        [],
        $ver
    );

    wp_enqueue_script(
        'blank-main',
        get_template_directory_uri() . '/js/main.js',
        [],
        $ver,
        true
    );

    // --- Truyền cấu hình API chung ---
    wp_localize_script('blank-main', 'BlankConfig', [
        'apiRoot'  => esc_url_raw(rest_url('wc/store/v1/')),
        'ajaxUrl'  => admin_url('admin-ajax.php'),
        'siteUrl'  => get_site_url(),
        'themeUrl' => get_template_directory_uri(),
        'nonce'    => $store_api_nonce,
    ]);

    // --- CSS/JS riêng cho single product ---
    if (is_product()) {
        $product = wc_get_product(get_the_ID());

        // Swiper CSS & JS
        wp_enqueue_style(
            'swiper',
            'https://cdn.jsdelivr.net/npm/swiper@11/swiper-bundle.min.css',
            [],
            '11'
        );

        wp_enqueue_script(
            'swiper',
            'https://cdn.jsdelivr.net/npm/swiper@11/swiper-bundle.min.js',
            [],
            '11',
            true
        );

        wp_enqueue_style(
            'blank-single-product',
            get_template_directory_uri() . '/css/single-product.css',
            ['swiper'],
            $ver
        );

        wp_enqueue_script(
            'blank-single-product',
            get_template_directory_uri() . '/js/single-product.js',
            ['jquery', 'swiper'],
            $ver,
            true
        );

        // Lấy dữ liệu variations và product type
        $is_variable = $product ? $product->is_type('variable') : false;
        $is_simple = $product ? $product->is_type('simple') : false;
        $available_variations = [];
        
        if ($product && $is_variable) {
            /** @var WC_Product_Variable $product */
            $available_variations = $product->get_available_variations();
        }

        wp_localize_script('blank-single-product', 'ProductConfig', [
            'id'           => get_the_ID(),
            'title'        => get_the_title(),
            'price'        => $product ? $product->get_price() : 0,
            'currency'     => get_woocommerce_currency_symbol(),
            'apiRoot'      => esc_url_raw(rest_url('wc/store/v1/')),
            'nonce'        => $store_api_nonce,
            'productId'    => $product ? $product->get_id() : 0,
            'productType'  => $product ? $product->get_type() : 'simple',
            'isVariable'   => $is_variable ? '1' : '0',
            'isSimple'     => $is_simple ? '1' : '0',
            'variations'   => $available_variations,
            'storeApiNonce' => $store_api_nonce,
        ]);
    } elseif (is_page_template('cart.php')) {

        wp_enqueue_style(
            'blank-cart',
            get_template_directory_uri() . '/css/cart.css',
            [],
            $ver
        );

        wp_enqueue_script(
            'blank-cart',
            get_template_directory_uri() . '/js/cart.js',
            [],
            $ver,
            true
        );

        wp_localize_script('blank-cart', 'CartConfig', [
            'apiRoot' => esc_url_raw(rest_url('wc/store/v1/')),
            'nonce'   => $store_api_nonce,
            'checkoutUrl' => wc_get_checkout_url(),
        ]);
    } elseif (is_page_template('checkout.php')) {

        wp_enqueue_style(
            'blank-checkout',
            get_template_directory_uri() . '/css/checkout.css',
            [],
            $ver
        );

        wp_enqueue_script(
            'blank-checkout',
            get_template_directory_uri() . '/js/checkout.js',
            [],
            $ver,
            true
        );

        wp_localize_script('blank-checkout', 'CheckoutConfig', [
            'apiRoot'        => esc_url_raw(rest_url('wc/store/v1/')),
            'nonce'          => $store_api_nonce,
            'checkoutUrl'    => wc_get_checkout_url(),
            'countries'      => WC()->countries ? WC()->countries->get_countries() : [],
            'states'         => WC()->countries ? WC()->countries->get_states() : [],
            'defaultCountry' => WC()->countries ? WC()->countries->get_base_country() : 'VN',
            'defaultState'   => WC()->countries ? WC()->countries->get_base_state() : '',
        ]);
    }
});
