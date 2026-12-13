---
layout: default
permalink: /news/
title: news
description: Updates on research, teaching and open educational software by Kirti Prakash.
nav: true
nav_order: 4
---

<div class="home-page news-page">
  <section class="home-hero no-portrait" aria-labelledby="news-title">
    <p class="hero-eyebrow">Research &amp; teaching</p>
    <h1 id="news-title">News</h1>
  </section>
  <div class="kp-detail">
    {% for update in site.data.updates %}
      <article class="kp-story">
        <time class="kp-overline" datetime="{{ update.date }}">{{ update.month }}</time>
        <h2><a href="{{ update.url | relative_url }}">{{ update.title | escape }} <span class="kp-out" aria-hidden="true">→</span></a></h2>
        <p>{{ update.text | escape }}</p>
        {% if update.image %}
          <img src="{{ update.image | prepend: '/assets/img/news/' | relative_url }}" alt="{{ update.alt | escape }}" loading="lazy">
        {% endif %}
      </article>
    {% endfor %}
  </div>
</div>
