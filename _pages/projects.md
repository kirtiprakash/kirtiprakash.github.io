---
layout: default
title: research
permalink: /projects/
description: Research in quantitative microscopy, chromosome structure, biomedical AI and the governance of intelligent systems.
nav: true
nav_order: 1
---

<div class="home-page research-page">
  <section class="home-hero no-portrait" aria-labelledby="research-title">
    <p class="hero-eyebrow">AI for Science &amp; Society</p>
    <h1 id="research-title">Research</h1>
    <p class="hero-intro">My research connects measurement, inference and decision-making: from quantitative microscopy and genome biology to biomedical AI, scientific education and the governance of intelligent systems.</p>
    <div class="hero-actions">
      <a class="button button-primary" href="{{ '/publications/' | relative_url }}">Publications →</a>
      <a class="button button-secondary" href="{{ '/' | relative_url }}#contact">Work with me →</a>
      <a class="button button-secondary" href="{{ '/assets/pdf/kirti_prakash_cv.pdf' | relative_url }}" download>Download CV ↓</a>
    </div>
  </section>
  <div class="kp-detail">
    {% for area in site.data.research %}
      <section id="{{ area.id }}" class="kp-direction" aria-labelledby="{{ area.id }}-title">
        <img src="{{ area.image | prepend: '/assets/img/home/' | append: '.svg' | relative_url }}" width="420" height="170" alt="">
        <div>
          <p class="kp-overline">0{{ forloop.index }} · {{ area.name | escape }}</p>
          <h2 id="{{ area.id }}-title">{{ area.question }}</h2>
          <p>{{ area.description }}</p>
          <div class="kp-resources">
            {% for resource in area.links %}
              <a href="{{ resource[1] | relative_url }}">{{ resource[0] | escape }} <span class="kp-out" aria-hidden="true">→</span></a>
            {% endfor %}
          </div>
        </div>
      </section>
    {% endfor %}
    <section aria-labelledby="projects">
      <h2 id="projects">Selected projects</h2>
      {% assign projects = site.projects | where: 'category', 'research' | sort: 'importance' %}
      {% for project in projects %}
        <h3><a href="{{ project.url | relative_url }}">{{ project.title | escape }} <span aria-hidden="true">→</span></a></h3>
        <p>{{ project.description | escape }}</p>
      {% endfor %}
    </section>
  </div>
</div>
