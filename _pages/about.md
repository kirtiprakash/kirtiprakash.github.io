---
layout: about
title: home
permalink: /
eyebrow: AI for Science & Society
description: Kirti Prakash, Senior Lecturer at Anglia Ruskin University in Cambridge. Research in microscopy, genome biology and AI, with interactive laboratories for students.
introduction: I develop AI and quantitative methods for scientific discovery, from DNA organisation to immune cells in tumours. I also study responsible AI and scientific education, and build interactive teaching laboratories.
---

<section class="kp-section" aria-labelledby="featured">
  <div class="kp-heading">
    <h2 id="featured">Featured work</h2>
    <a href="{{ '/publications/' | relative_url }}">All publications <span aria-hidden="true">→</span></a>
  </div>
  <div class="kp-features">
    {% for work in site.data.highlights %}
      <a class="kp-feature" href="https://doi.org/{{ work.doi }}">
        <img src="{{ work.image | prepend: '/assets/img/home/' | append: '.svg' | relative_url }}" width="420" height="170" alt="">
        <div class="kp-feature-body">
          <p class="kp-overline">{{ work.tag | escape }}</p>
          <h3>{{ work.question }}</h3>
          <p>{{ work.description }}</p>
          <div class="kp-source"><span><em>{{ work.venue }}</em> · {{ work.year }}</span><span class="kp-out" aria-hidden="true">→</span></div>
        </div>
      </a>
    {% endfor %}
  </div>
</section>

<section class="kp-section" aria-labelledby="research">
  <div class="kp-heading">
    <h2 id="research">Research directions</h2>
    <a href="{{ '/projects/' | relative_url }}">All research <span aria-hidden="true">→</span></a>
  </div>
  <div class="kp-topics">
    {% for area in site.data.research %}
      <a class="kp-topic" href="{{ '/projects/' | relative_url }}#{{ area.id }}">
        <span aria-hidden="true">0{{ forloop.index }}</span>
        <div><h3>{{ area.name | escape }}</h3><p>{{ area.question }}</p></div>
        <span aria-hidden="true">→</span>
      </a>
    {% endfor %}
  </div>
</section>

<section class="kp-section" id="laboratories" aria-labelledby="labs-title">
  <div class="kp-heading">
    <h2 id="labs-title">Interactive laboratories</h2>
    <a href="{{ '/tools/' | relative_url }}">Other tools <span aria-hidden="true">→</span></a>
  </div>
  <div class="kp-labs">
    <a class="kp-lab" href="{{ '/MLTools/' | relative_url }}">
      <div><h3>MLTools <span class="kp-out" aria-hidden="true">→</span></h3><p>Change a model, test a prediction and explore the maths and Python behind it.</p></div>
      <img src="{{ '/assets/img/home/MLTools.jpg' | relative_url }}" width="840" height="496" alt="" loading="lazy">
    </a>
    <a class="kp-lab" href="{{ '/Micrographia/' | relative_url }}">
      <div><h3>Micrographia <span class="kp-out" aria-hidden="true">→</span></h3><p>Explore how a microscope forms an image and what limits the detail you can see.</p></div>
      <img src="{{ '/assets/img/home/Micrographia.jpg' | relative_url }}" width="840" height="496" alt="" loading="lazy">
    </a>
  </div>
</section>

<section class="kp-section kp-split" aria-labelledby="updates">
  <div class="kp-heading"><h2 id="updates">Latest news</h2><a href="{{ '/news/' | relative_url }}">All news <span aria-hidden="true">→</span></a></div>
  <ul class="kp-list">
    {% for update in site.data.updates limit: 3 %}
      <li><a href="{{ update.url | relative_url }}"><time datetime="{{ update.date }}">{{ update.month }}</time><span>{{ update.title | escape }}</span><span class="kp-out" aria-hidden="true">→</span></a></li>
    {% endfor %}
  </ul>
</section>

<section class="kp-section kp-split" aria-labelledby="selected">
  <div class="kp-heading"><h2 id="selected">Selected publications</h2><a href="{{ '/publications/' | relative_url }}">Full bibliography <span aria-hidden="true">→</span></a></div>
  <ul class="kp-list kp-papers">
    {% for paper in site.data.selected_works %}
      <li><a href="https://doi.org/{{ paper.doi }}"><time datetime="{{ paper.year }}">{{ paper.year }}</time><span>{{ paper.title }}<em>{{ paper.journal }}</em></span><span class="kp-out" aria-hidden="true">→</span></a></li>
    {% endfor %}
  </ul>
</section>

<section class="kp-campus" aria-labelledby="campus">
  <div>
    <p class="kp-overline">Teaching in Cambridge &amp; Hangzhou</p>
    <h2 id="campus">Anglia Ruskin University × China Jiliang University</h2>
    <p>I teach students how to represent knowledge, train models and build neural networks through a sequence of three modules in semantic data technologies, advanced machine learning and deep learning.</p>
    <a href="{{ '/aru-cjlu-ai-2026/' | relative_url }}">Explore the ARU–CJLU portal <span class="kp-out" aria-hidden="true">→</span></a>
    <a href="{{ '/teaching/' | relative_url }}">Teaching &amp; supervision <span aria-hidden="true">→</span></a>
  </div>
</section>

<section class="kp-section kp-split" aria-labelledby="about">
  <div class="kp-heading"><h2 id="about">About me</h2><a href="{{ '/cv/' | relative_url }}">Academic CV <span aria-hidden="true">→</span></a></div>
  <div class="kp-bio">
    <p>I trained in computer science at Aalto University and in biology at Heidelberg University. I began by modelling the histone code during my master’s degree. For my PhD, I turned to microscopy to see how DNA folds inside cells.</p>
    <p>My doctoral research received the Springer Best PhD Thesis Prize and became the book <a href="https://doi.org/10.1007/978-3-319-52183-1"><em>Chromatin Architecture</em></a>. I was elected a Fellow of the Royal Microscopical Society in 2022.</p>
  </div>
</section>

<section class="kp-section" id="contact" aria-labelledby="work-with-me">
  <div class="kp-heading">
    <h2 id="work-with-me">Work with me</h2>
    <a href="mailto:{{ site.email }}">{{ site.email }} <span class="kp-out" aria-hidden="true">→</span></a>
  </div>
  <div class="kp-paths">
    <div><h3>Prospective PhD students</h3><p>Tell me which research question interests you and how you would approach it.</p><a href="mailto:{{ site.email }}?subject=PhD%20enquiry">Discuss a PhD <span aria-hidden="true">→</span></a></div>
    <div><h3>Postdoctoral researchers</h3><p>If you are considering a fellowship, share your project idea and the scheme you have in mind.</p><a href="mailto:{{ site.email }}?subject=Postdoctoral%20fellowship">Discuss a fellowship <span aria-hidden="true">→</span></a></div>
    <div><h3>Collaborators</h3><p>I welcome joint projects in microscopy, AI, genome biology and science education.</p><a href="mailto:{{ site.email }}?subject=Research%20collaboration">Propose a project <span aria-hidden="true">→</span></a></div>
  </div>
  <nav class="kp-profiles" aria-label="Academic and social profiles">
    <a href="https://www.aru.ac.uk/people/kirti-prakash">ARU profile</a>
    <a href="https://orcid.org/{{ site.orcid_id }}">ORCID</a>
    <a href="https://scholar.google.com/citations?user={{ site.scholar_userid }}&amp;hl=en">Google Scholar</a>
    <a href="https://github.com/{{ site.github_username }}">GitHub</a>
    <a href="https://www.linkedin.com/in/{{ site.linkedin_username }}/">LinkedIn</a>
    <a href="https://www.researchgate.net/profile/Kirti_Prakash2">ResearchGate</a>
    <a href="https://www.scopus.com/authid/detail.uri?authorId={{ site.scopus_id }}">Scopus</a>
    <a href="https://bsky.app/profile/{{ site.bluesky_url }}">Bluesky</a>
    <a href="https://x.com/{{ site.x_username }}">X</a>
  </nav>
</section>
