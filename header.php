<!DOCTYPE html>
<html <?php language_attributes(); ?>>
<head>
  <meta charset="<?php bloginfo( 'charset' ); ?>">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <?php wp_head(); ?>
</head>
<body <?php body_class(); ?>>
  <header style="background:#f3f3f3;padding:12px 0;">
    <div class="container">
      <h1><a href="<?php echo esc_url( home_url('/') ); ?>">Blank WooCommerce</a></h1>
    </div>
  </header>
  <main class="container">
