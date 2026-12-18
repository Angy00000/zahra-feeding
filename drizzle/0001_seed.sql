CREATE SEQUENCE IF NOT EXISTS order_number_seq START WITH 1 INCREMENT BY 1;
--> statement-breakpoint
INSERT INTO categories (name, slug, description, position) VALUES ('Classiques','classiques','Bissap, bouye, mangue',1),('Fruités','fruites','Maad, fraise, fruit de la passion',2),('Cocktails','cocktails','Nos mélanges de fruits',3) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO delivery_zones (name, description, fee, delay, cod_allowed, is_pickup, position) VALUES ('Retrait sur place','Parcelles Assainies, Unité 9. Nous vous appelons pour convenir de l’heure.',0,'Le jour même ou le lendemain',true,true,1),('Livraison Parcelles Assainies','Toutes les unités des Parcelles Assainies',500,'Le jour même ou le lendemain',true,false,2),('Livraison Dakar','Plateau, Médina, Grand Yoff, Ouakam, Mermoz, Sacré-Cœur…',1500,'24 h',true,false,3),('Livraison banlieue','Pikine, Guédiawaye, Keur Massar, Malika, Rufisque',2000,'24 à 48 h',true,false,4);
--> statement-breakpoint
INSERT INTO products (name, slug, description, details, category_id, price, is_new, is_featured, published, is_demo) VALUES ('Jus de bissap','bissap','Le grand classique sénégalais, préparé à partir de fleurs d''hibiscus. Une belle couleur rubis et un goût franc, légèrement acidulé, à servir bien frais.','À conserver au réfrigérateur. Bien agiter avant de servir et consommer rapidement après ouverture.',(SELECT id FROM categories WHERE slug='classiques'),500,false,true,true,false);
--> statement-breakpoint
INSERT INTO product_images (product_id, url, alt, position) VALUES ((SELECT id FROM products WHERE slug='bissap'),'/visuels/bissap.svg','Jus de bissap, bouteille Zahra’s Feeding',0);
--> statement-breakpoint
INSERT INTO variants (product_id, size, color, color_hex, sku, stock, price) VALUES ((SELECT id FROM products WHERE slug='bissap'),'25 cl','Nature','#7cc823','BISS-25CL',20,500);
--> statement-breakpoint
INSERT INTO variants (product_id, size, color, color_hex, sku, stock, price) VALUES ((SELECT id FROM products WHERE slug='bissap'),'33 cl','Nature','#7cc823','BISS-33CL',20,700);
--> statement-breakpoint
INSERT INTO variants (product_id, size, color, color_hex, sku, stock, price) VALUES ((SELECT id FROM products WHERE slug='bissap'),'50 cl','Nature','#7cc823','BISS-50CL',20,1000);
--> statement-breakpoint
INSERT INTO variants (product_id, size, color, color_hex, sku, stock, price) VALUES ((SELECT id FROM products WHERE slug='bissap'),'1 L','Nature','#7cc823','BISS-1L',20,2000);
--> statement-breakpoint
INSERT INTO products (name, slug, description, details, category_id, price, is_new, is_featured, published, is_demo) VALUES ('Jus de bouye','bouye','Le fruit du baobab, travaillé en un jus onctueux et doux, à la texture veloutée. Un goût unique, entre douceur et légère acidité.','À conserver au réfrigérateur. Bien agiter avant de servir et consommer rapidement après ouverture.',(SELECT id FROM categories WHERE slug='classiques'),500,false,true,true,false);
--> statement-breakpoint
INSERT INTO product_images (product_id, url, alt, position) VALUES ((SELECT id FROM products WHERE slug='bouye'),'/visuels/bouye.svg','Jus de bouye, bouteille Zahra’s Feeding',0);
--> statement-breakpoint
INSERT INTO variants (product_id, size, color, color_hex, sku, stock, price) VALUES ((SELECT id FROM products WHERE slug='bouye'),'25 cl','Nature','#7cc823','BOUY-25CL',20,500);
--> statement-breakpoint
INSERT INTO variants (product_id, size, color, color_hex, sku, stock, price) VALUES ((SELECT id FROM products WHERE slug='bouye'),'33 cl','Nature','#7cc823','BOUY-33CL',20,700);
--> statement-breakpoint
INSERT INTO variants (product_id, size, color, color_hex, sku, stock, price) VALUES ((SELECT id FROM products WHERE slug='bouye'),'50 cl','Nature','#7cc823','BOUY-50CL',20,1000);
--> statement-breakpoint
INSERT INTO variants (product_id, size, color, color_hex, sku, stock, price) VALUES ((SELECT id FROM products WHERE slug='bouye'),'1 L','Nature','#7cc823','BOUY-1L',20,2000);
--> statement-breakpoint
INSERT INTO products (name, slug, description, details, category_id, price, is_new, is_featured, published, is_demo) VALUES ('Jus de mangue','mangue','Des mangues bien mûres pour un jus généreux et parfumé, doux et ensoleillé. Le préféré des petits comme des grands.','À conserver au réfrigérateur. Bien agiter avant de servir et consommer rapidement après ouverture.',(SELECT id FROM categories WHERE slug='classiques'),500,false,true,true,false);
--> statement-breakpoint
INSERT INTO product_images (product_id, url, alt, position) VALUES ((SELECT id FROM products WHERE slug='mangue'),'/visuels/mangue.svg','Jus de mangue, bouteille Zahra’s Feeding',0);
--> statement-breakpoint
INSERT INTO variants (product_id, size, color, color_hex, sku, stock, price) VALUES ((SELECT id FROM products WHERE slug='mangue'),'25 cl','Nature','#7cc823','MANG-25CL',20,500);
--> statement-breakpoint
INSERT INTO variants (product_id, size, color, color_hex, sku, stock, price) VALUES ((SELECT id FROM products WHERE slug='mangue'),'33 cl','Nature','#7cc823','MANG-33CL',20,700);
--> statement-breakpoint
INSERT INTO variants (product_id, size, color, color_hex, sku, stock, price) VALUES ((SELECT id FROM products WHERE slug='mangue'),'50 cl','Nature','#7cc823','MANG-50CL',20,1000);
--> statement-breakpoint
INSERT INTO variants (product_id, size, color, color_hex, sku, stock, price) VALUES ((SELECT id FROM products WHERE slug='mangue'),'1 L','Nature','#7cc823','MANG-1L',20,2000);
--> statement-breakpoint
INSERT INTO products (name, slug, description, details, category_id, price, is_new, is_featured, published, is_demo) VALUES ('Jus de maad','maad','Le maad, fruit sauvage de nos régions, donne un jus acidulé et rafraîchissant au caractère bien à lui.','À conserver au réfrigérateur. Bien agiter avant de servir et consommer rapidement après ouverture.',(SELECT id FROM categories WHERE slug='fruites'),600,false,false,true,false);
--> statement-breakpoint
INSERT INTO product_images (product_id, url, alt, position) VALUES ((SELECT id FROM products WHERE slug='maad'),'/visuels/maad.svg','Jus de maad, bouteille Zahra’s Feeding',0);
--> statement-breakpoint
INSERT INTO variants (product_id, size, color, color_hex, sku, stock, price) VALUES ((SELECT id FROM products WHERE slug='maad'),'25 cl','Nature','#7cc823','MAAD-25CL',0,600);
--> statement-breakpoint
INSERT INTO variants (product_id, size, color, color_hex, sku, stock, price) VALUES ((SELECT id FROM products WHERE slug='maad'),'33 cl','Nature','#7cc823','MAAD-33CL',0,800);
--> statement-breakpoint
INSERT INTO variants (product_id, size, color, color_hex, sku, stock, price) VALUES ((SELECT id FROM products WHERE slug='maad'),'50 cl','Nature','#7cc823','MAAD-50CL',0,1200);
--> statement-breakpoint
INSERT INTO variants (product_id, size, color, color_hex, sku, stock, price) VALUES ((SELECT id FROM products WHERE slug='maad'),'1 L','Nature','#7cc823','MAAD-1L',0,2500);
--> statement-breakpoint
INSERT INTO products (name, slug, description, details, category_id, price, is_new, is_featured, published, is_demo) VALUES ('Jus de fraise','fraise','Un jus gourmand et fruité, d''un rose éclatant, pour les amateurs de saveurs douces.','À conserver au réfrigérateur. Bien agiter avant de servir et consommer rapidement après ouverture.',(SELECT id FROM categories WHERE slug='fruites'),600,false,false,true,false);
--> statement-breakpoint
INSERT INTO product_images (product_id, url, alt, position) VALUES ((SELECT id FROM products WHERE slug='fraise'),'/visuels/fraise.svg','Jus de fraise, bouteille Zahra’s Feeding',0);
--> statement-breakpoint
INSERT INTO variants (product_id, size, color, color_hex, sku, stock, price) VALUES ((SELECT id FROM products WHERE slug='fraise'),'25 cl','Nature','#7cc823','FRAI-25CL',0,600);
--> statement-breakpoint
INSERT INTO variants (product_id, size, color, color_hex, sku, stock, price) VALUES ((SELECT id FROM products WHERE slug='fraise'),'33 cl','Nature','#7cc823','FRAI-33CL',0,800);
--> statement-breakpoint
INSERT INTO variants (product_id, size, color, color_hex, sku, stock, price) VALUES ((SELECT id FROM products WHERE slug='fraise'),'50 cl','Nature','#7cc823','FRAI-50CL',0,1200);
--> statement-breakpoint
INSERT INTO variants (product_id, size, color, color_hex, sku, stock, price) VALUES ((SELECT id FROM products WHERE slug='fraise'),'1 L','Nature','#7cc823','FRAI-1L',0,2500);
--> statement-breakpoint
INSERT INTO products (name, slug, description, details, category_id, price, is_new, is_featured, published, is_demo) VALUES ('Jus de fruit de la passion','passion','Un jus parfumé et vif, à l''acidité tonique, qui réveille les papilles.','À conserver au réfrigérateur. Bien agiter avant de servir et consommer rapidement après ouverture.',(SELECT id FROM categories WHERE slug='fruites'),600,false,false,true,false);
--> statement-breakpoint
INSERT INTO product_images (product_id, url, alt, position) VALUES ((SELECT id FROM products WHERE slug='passion'),'/visuels/passion.svg','Jus de fruit de la passion, bouteille Zahra’s Feeding',0);
--> statement-breakpoint
INSERT INTO variants (product_id, size, color, color_hex, sku, stock, price) VALUES ((SELECT id FROM products WHERE slug='passion'),'25 cl','Nature','#7cc823','PASS-25CL',0,600);
--> statement-breakpoint
INSERT INTO variants (product_id, size, color, color_hex, sku, stock, price) VALUES ((SELECT id FROM products WHERE slug='passion'),'33 cl','Nature','#7cc823','PASS-33CL',0,800);
--> statement-breakpoint
INSERT INTO variants (product_id, size, color, color_hex, sku, stock, price) VALUES ((SELECT id FROM products WHERE slug='passion'),'50 cl','Nature','#7cc823','PASS-50CL',0,1200);
--> statement-breakpoint
INSERT INTO variants (product_id, size, color, color_hex, sku, stock, price) VALUES ((SELECT id FROM products WHERE slug='passion'),'1 L','Nature','#7cc823','PASS-1L',0,2500);
--> statement-breakpoint
INSERT INTO products (name, slug, description, details, category_id, price, is_new, is_featured, published, is_demo) VALUES ('Cocktail de fruits','cocktail','Un mélange de fruits pensé pour marier douceur et fraîcheur. La recette change au fil des saisons.','À conserver au réfrigérateur. Bien agiter avant de servir et consommer rapidement après ouverture.',(SELECT id FROM categories WHERE slug='cocktails'),600,false,false,true,false);
--> statement-breakpoint
INSERT INTO product_images (product_id, url, alt, position) VALUES ((SELECT id FROM products WHERE slug='cocktail'),'/visuels/cocktail.svg','Cocktail de fruits, bouteille Zahra’s Feeding',0);
--> statement-breakpoint
INSERT INTO variants (product_id, size, color, color_hex, sku, stock, price) VALUES ((SELECT id FROM products WHERE slug='cocktail'),'25 cl','Nature','#7cc823','COCK-25CL',0,600);
--> statement-breakpoint
INSERT INTO variants (product_id, size, color, color_hex, sku, stock, price) VALUES ((SELECT id FROM products WHERE slug='cocktail'),'33 cl','Nature','#7cc823','COCK-33CL',0,800);
--> statement-breakpoint
INSERT INTO variants (product_id, size, color, color_hex, sku, stock, price) VALUES ((SELECT id FROM products WHERE slug='cocktail'),'50 cl','Nature','#7cc823','COCK-50CL',0,1200);
--> statement-breakpoint
INSERT INTO variants (product_id, size, color, color_hex, sku, stock, price) VALUES ((SELECT id FROM products WHERE slug='cocktail'),'1 L','Nature','#7cc823','COCK-1L',0,2500);
