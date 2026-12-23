# 视觉资产制作记录 · Art direction

内置 ImageGen 生成美术资产，FFmpeg 转码输出。影片只采样前两张表面材质，概念图和海报仅用于配色参考、传播包装。几何、位移、光照、动态水面与运镜均由运行时计算。

## 01 · public/nebula.webp

Use case: stylized-concept. A production 2K panoramic equirectangular seamless celestial texture map of the night sky only. Wide 2048x1024 2:1, edge-to-edge. The top edge and lower edge fade into nearly uniform ink-violet night. Deep, rich, very dark midnight navy, ultramarine, sparse distant tiny stars. A long diagonal Milky Way nebula of subtle wispy cyan, sapphire and muted orchid cosmic dust curling across the upper-middle band like wind in a Song-dynasty ink wash painting with a suggestion of fine Chinese auspicious cloud lines in faint turquoise and hair-thin glimmering golden threads. Romantic cinematic sci-fi atmosphere. Sharp intricate internal detail, realistic stars with negative space, quiet dark areas for other bright objects to be rendered in front. Seamless left and right continuation, no single focal object. Flat sky texture only, no land, no moon, no sun, no buildings, no horizon line, no people, no text, no watermark, no borders.

## 02 · public/filigree.webp

Use case: stylized-concept. Seamlessly repeating precious antique gilt mechanical micro-engraving material swatch for a beautiful ornate Chinese celestial music box birthday cake. Exactly square 2048x2048. Flat orthographic texture atlas of a SINGLE continuous tileable surface, a dark peacock jade enamel background with very fine champagne gold and patinated copper filigree, celestial stars, fine concentric astronomical dials, radial gears, tiny delicate lotus scrollwork, stylized auspicious Chinese cloud spirals, a few hairline glowing turquoise inlays. Luxurious jewelry macro detail, repeats evenly in both directions, medium-scale motifs, refined precise gold line thickness and engraved craftsmanship. Dark enough for emissive highlights in 3D. No focal object, no central medallion, no frame, no perspective, no letters, no numerals, no text, no seam, no watermark, no surrounding space, no mockup.

## 03 · art/concept_65.png

Use case: stylized-concept. A single wide 16:9 film still, 2048x1152. Keyframe 65 seconds for an original real-time 3D cinematic: at midnight a shower of golden sparks is being pulled into the silhouette of an extraordinary floating clockwork birthday cake over the river of a futuristic Chinese city. The magical cake is the main subject, hovering above rippling dark blue water. It has three clearly articulated tiers, warm porcelain cream scallops, shiny red berries, rose pink flowers, intricate golden gears, narrow engraved jade enamel bands, rotating luminous brass armillaries and a golden burning candle. Delicate swoops of stardust spiral around it. Behind, a monumental floating Chinese astronomical clock pagoda, its golden astronomical dial and curved teal tiled roofs in dreamy mist, a long distant skyline with soft warm windows, small sky lanterns, stars and gold, coral and pale cyan chrysanthemum fireworks reflected in the water. Palette: deep nocturnal sapphire and ink violet, warm ivory, jade, peach, champagne-gold. Sophisticated cinematic color grading, atmospheric volumetric shafts of light, restrained halation around points of light with black levels and microdetails preserved. Centered symmetrical hero shot with breathing room above cake for title. No words, no text, no UI, no watermark, no people.

## 04 · 海报构图初稿

Use case: ads-marketing. A single finished premium 9:16 vertical Chinese New Year and birthday animated film poster, tall portrait format 1152x2048, full bleed, collectible limited edition. Top section dramatic large beautifully kerned champagne-gold high contrast serif numerals reading exactly "2027", and directly underneath in delicate clear Chinese title typography "跨年钟声与我的生日序章". A tiny decorative star diamond and elegant celestial linework. Lower center show an exquisite sumptuous floating three-tier clockwork birthday cake, gorgeous ivory piped frosting, gold and jade enamel filigree, small ruby berries, delicate pink flowers, an intensely luminous golden candle with a flame. A sweeping golden orbital ring of fireworks spirals into it. Rising over it a majestic Chinese astronomical clock pagoda with glowing round gold dial, veridian glazed sweeping eaves and hanging lanterns. Surrounding dark blue midnight river city, a shower of distant coral and luminous gold chrysanthemum fireworks on either side, handful of tiny flying Chinese lanterns and deep ultramarine starry Milky Way sky. Rich dark navy negative space under the cake with reflections on water at the very bottom; elegant small centered date line "2027.01.01" and micro spaced type "G E N E S I S" near the foot with safe trim margins. Epic yet intimate, original cinematic 3D key art with meticulous details, subtle luminous light, exquisite professional Chinese editorial typography, coherent scale. No other text, no fake credits, no frame, no people, no logos, no watermark.

## 05 · poster_2027.png 署名定稿

Use case: ads-marketing, edit. Edit the existing poster into an exact 9:16 portrait film poster. Keep the beautiful gold typographic "2027", Chinese title "跨年钟声与我的生日序章", the clocktower, three tier cake, candle, reflections, fine detailing, water, colors, the bottom date and everything else just as depicted. Extend outwards at left and right to give the title and fireworks breathing space, do not crop. The one personalization: in place of the very small lettering "G E N E S I S" at the foot below the date, put the name "ChaoYuZhang" exactly in mixed case (C h a o Y u Z h a n g), gold refined readable serif, medium size. The four and only text elements in the finished poster should read exactly "2027" at the top, "跨年钟声与我的生日序章" just below, "2027.01.01" near the bottom, "ChaoYuZhang" just under the date. No added frames, no other text. Target exactly 1152x2048, 9:16.

## 规格

| 文件 | 生成像素 | 交付像素 | 转换 |
| --- | --- | --- | --- |
| nebula.webp | 1774 × 887 | 2048 × 1024 | Lanczos · WebP Q93 |
| filigree.webp | 1254 × 1254 | 2048 × 2048 | Lanczos · WebP Q52 |
| concept_65.png | 1672 × 941 | 原尺寸 | 原图保留 |
| poster_2027.png | 941 × 1672 | 1152 × 2048 | Lanczos · PNG |

2K 为交付分辨率。两张材质都在内置生图后重采样。星云的水平接缝由周期采样处理，珐琅使用镜像平铺。
