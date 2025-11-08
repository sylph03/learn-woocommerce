<?php
/**
 * Template Name: Cart Page
 */
get_header();
?>
<section class="cart-page">
  <div class="container">
    <h1>Giỏ hàng</h1>

    <div id="cart-state" style="display:none">Đang tải giỏ hàng…</div>
    <div id="cart-error" class="cart-message error" style="display:none"></div>

    <div id="cart-container">
      <table class="cart-table">
        <thead>
          <tr>
            <th>Sản phẩm</th>
            <th>Giá</th>
            <th>Số lượng</th>
            <th>Tổng</th>
            <th></th>
          </tr>
        </thead>
        <tbody id="cart-items"></tbody>
      </table>

      <div id="cart-bottom" class="cart-bottom"></div>
    </div>
  </div>
</section>

<?php get_footer(); ?>