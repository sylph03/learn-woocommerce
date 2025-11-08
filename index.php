<?php get_header(); ?>

<h2>Sản phẩm mới nhất</h2>

<div class="products">
  <?php
  // Hiển thị danh sách sản phẩm cơ bản
  $args = ['post_type' => 'product', 'posts_per_page' => 8];
  $loop = new WP_Query($args);
  if ( $loop->have_posts() ) :
    while ( $loop->have_posts() ) : $loop->the_post(); global $product; ?>
      <div class="card" style="border:1px solid #ddd;padding:8px;margin-bottom:12px;">
        <a href="<?php the_permalink(); ?>">
          <?php if ( has_post_thumbnail() ) the_post_thumbnail('medium'); ?>
          <h3><?php the_title(); ?></h3>
        </a>
        <p><?php echo $product->get_price_html(); ?></p>
        <a href="<?php the_permalink(); ?>"><button>Xem chi tiết</button></a>
      </div>
    <?php endwhile;
  else:
    echo '<p>Chưa có sản phẩm nào.</p>';
  endif;
  wp_reset_postdata();
  ?>
</div>

<?php get_footer(); ?>
