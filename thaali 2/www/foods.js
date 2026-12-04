// Thaali food database. Values are typical per-serving estimates (home-style or common restaurant portions).
// Format: name | also known as | category | serving | kcal | protein g | carbs g | fat g
(function () {
  const RAW = `
Roti (chapati)|phulka rotli|Breads|1 medium|100|3|18|2
Paratha, plain|parantha|Breads|1 piece|200|4|28|8
Aloo paratha|potato paratha|Breads|1 piece|290|6|40|12
Gobi paratha|cauliflower paratha|Breads|1 piece|260|6|36|10
Paneer paratha|cottage cheese paratha|Breads|1 piece|320|10|36|15
Naan, plain||Breads|1 piece|260|8|45|5
Butter naan||Breads|1 piece|320|8|45|11
Garlic naan||Breads|1 piece|300|8|46|9
Kulcha|amritsari kulcha|Breads|1 piece|230|6|38|6
Tandoori roti||Breads|1 piece|120|4|23|1
Rumali roti||Breads|1 piece|120|4|24|1
Missi roti|besan roti|Breads|1 piece|140|5|20|4
Bajra roti|millet roti|Breads|1 piece|120|3|22|2
Jowar roti|sorghum roti|Breads|1 piece|110|3|22|1
Makki di roti|corn roti|Breads|1 piece|150|3|28|3
Puri|poori|Breads|1 piece|100|2|12|5
Bhatura||Breads|1 piece|250|6|34|10
Thepla|methi thepla|Breads|1 piece|110|3|16|4
Bread slice, white||Breads|1 slice|75|2|14|1
Bread slice, brown|whole wheat bread|Breads|1 slice|70|3|12|1
Steamed rice|white rice chawal|Rice|1 cup|205|4|45|0.4
Brown rice||Rice|1 cup|215|5|45|2
Jeera rice|cumin rice|Rice|1 cup|240|4|44|5
Vegetable pulao|veg pulav|Rice|1 cup|250|5|42|7
Chicken biryani||Rice|1 plate|550|25|65|20
Mutton biryani|gosht biryani|Rice|1 plate|620|28|62|28
Veg biryani||Rice|1 plate|450|10|70|15
Egg biryani||Rice|1 plate|520|20|66|18
Chicken pulao|yakhni pulao|Rice|1 plate|480|24|58|16
Khichdi|moong dal khichdi|Rice|1 bowl|220|8|38|4
Curd rice|dahi chawal|Rice|1 bowl|230|6|38|6
Lemon rice||Rice|1 cup|250|5|42|7
Tehri|vegetable tahari|Rice|1 plate|420|8|65|14
Poha|flattened rice|Breakfast|1 plate|250|5|45|6
Upma|rava upma|Breakfast|1 bowl|230|5|35|8
Idli|steamed rice cake|Breakfast|2 pieces|120|4|24|1
Dosa, plain||Breakfast|1 piece|135|3|22|4
Masala dosa||Breakfast|1 piece|250|5|38|9
Uttapam||Breakfast|1 piece|190|6|30|5
Medu vada|vada|Breakfast|1 piece|130|4|14|7
Sambar vada||Breakfast|1 piece|180|6|20|8
Daliya|porridge broken wheat|Breakfast|1 bowl|180|6|34|3
Oats porridge|oatmeal|Breakfast|1 bowl|160|6|28|3
Halwa puri|halwa poori nashta|Breakfast|1 plate|550|8|72|26
Chana puri|chole puri|Breakfast|1 plate|520|13|68|22
Aloo puri|aloo poori|Breakfast|1 plate|480|8|64|21
Paratha with omelette|anda paratha|Breakfast|1 plate|420|16|30|26
Cornflakes with milk||Breakfast|1 bowl|220|7|40|4
Granola with milk||Breakfast|1 bowl|320|9|48|10
Dal tadka|yellow dal|Dal & Veg|1 bowl|190|10|26|5
Dal fry|tarka dal|Dal & Veg|1 bowl|200|10|26|6
Dal makhani|black dal|Dal & Veg|1 bowl|300|11|27|16
Moong dal||Dal & Veg|1 bowl|150|9|22|3
Masoor dal|red lentils|Dal & Veg|1 bowl|160|10|24|3
Chana dal||Dal & Veg|1 bowl|210|11|30|5
Chana masala|chole chickpea curry|Dal & Veg|1 bowl|280|12|36|10
Rajma|kidney bean curry|Dal & Veg|1 bowl|250|12|38|6
Lobia|black eyed peas curry|Dal & Veg|1 bowl|210|11|32|4
Sambar||Dal & Veg|1 bowl|130|6|18|4
Kadhi|kadhi pakora|Dal & Veg|1 bowl|250|8|20|15
Palak paneer|spinach cottage cheese|Dal & Veg|1 bowl|280|13|9|22
Paneer butter masala|paneer makhani|Dal & Veg|1 bowl|380|14|12|32
Matar paneer||Dal & Veg|1 bowl|330|13|14|25
Kadhai paneer|karahi paneer|Dal & Veg|1 bowl|350|14|10|29
Shahi paneer||Dal & Veg|1 bowl|390|13|13|33
Aloo gobi|potato cauliflower|Dal & Veg|1 bowl|180|4|22|9
Aloo matar|potato peas|Dal & Veg|1 bowl|200|5|26|9
Aloo jeera||Dal & Veg|1 bowl|190|3|28|8
Bhindi masala|okra|Dal & Veg|1 bowl|150|3|14|9
Baingan bharta|brinjal eggplant|Dal & Veg|1 bowl|150|3|14|9
Mixed vegetable curry|sabzi|Dal & Veg|1 bowl|150|4|16|8
Palak sabzi|saag spinach|Dal & Veg|1 bowl|130|5|10|8
Sarson da saag|mustard greens|Dal & Veg|1 bowl|190|6|14|13
Tinda masala||Dal & Veg|1 bowl|120|3|14|6
Lauki sabzi|bottle gourd|Dal & Veg|1 bowl|100|2|12|5
Chicken curry|murgh salan|Meat & Egg|1 bowl|300|26|8|18
Chicken karahi|chicken kadai|Meat & Egg|1 bowl|380|30|7|26
Butter chicken|murgh makhani|Meat & Egg|1 bowl|440|28|12|32
Chicken korma||Meat & Egg|1 bowl|400|27|10|28
Chicken handi|handi|Meat & Egg|1 bowl|380|28|8|26
Chicken tikka masala||Meat & Egg|1 bowl|400|29|12|27
Mutton curry|gosht salan|Meat & Egg|1 bowl|380|26|6|28
Mutton karahi|gosht karahi|Meat & Egg|1 bowl|420|28|6|32
Keema|mince qeema|Meat & Egg|1 bowl|360|24|7|26
Keema matar||Meat & Egg|1 bowl|340|23|12|23
Nihari||Meat & Egg|1 bowl|450|28|8|34
Haleem||Meat & Egg|1 bowl|330|20|28|15
Paya|trotters soup|Meat & Egg|1 bowl|300|22|4|22
Palak gosht||Meat & Egg|1 bowl|360|25|8|26
Fish curry|machli|Meat & Egg|1 bowl|250|24|6|14
Fried fish|machli fry|Meat & Egg|1 piece|220|20|8|12
Prawn masala|jhinga|Meat & Egg|1 bowl|240|24|7|13
Chicken tikka||Meat & Egg|6 pieces|250|32|4|11
Tandoori chicken||Meat & Egg|1 leg|260|28|3|15
Seekh kebab||Meat & Egg|2 pieces|230|14|4|17
Shami kebab||Meat & Egg|2 pieces|200|12|10|12
Chapli kebab||Meat & Egg|1 piece|280|16|8|21
Reshmi kebab|malai kebab|Meat & Egg|4 pieces|280|26|6|17
Boti kebab|bihari boti|Meat & Egg|6 pieces|300|30|4|18
Boiled egg||Meat & Egg|1 egg|78|6|1|5
Fried egg|anda fry|Meat & Egg|1 egg|90|6|0.5|7
Omelette|masala omelette|Meat & Egg|2 eggs|200|13|1|15
Anda bhurji|egg bhurji scrambled|Meat & Egg|2 eggs|230|13|3|18
Egg curry|anda curry|Meat & Egg|1 bowl|280|14|8|21
Egg white||Meat & Egg|1 egg white|17|4|0.2|0
Grilled chicken breast|chicken breast|Meat & Egg|150 g|250|46|0|5
Samosa||Snacks|1 piece|260|4|28|15
Pakora|pakoray bhajia fritters|Snacks|5 pieces|250|6|24|15
Onion bhaji|kanda bhaji|Snacks|4 pieces|220|5|22|13
Kachori|khasta kachori|Snacks|1 piece|230|5|24|13
Aloo tikki||Snacks|1 piece|150|3|22|6
Pani puri|golgappa puchka|Snacks|6 pieces|200|3|30|8
Bhel puri||Snacks|1 plate|250|5|40|8
Sev puri||Snacks|1 plate|280|5|34|14
Papdi chaat|chaat|Snacks|1 plate|300|7|40|12
Aloo chaat||Snacks|1 plate|220|4|32|9
Samosa chaat||Snacks|1 plate|350|7|42|17
Dahi bhalla|dahi vada|Snacks|1 plate|250|8|30|10
Pav bhaji||Snacks|1 plate|550|12|75|22
Vada pav||Snacks|1 piece|290|6|40|12
Dabeli||Snacks|1 piece|280|6|40|10
Dhokla||Snacks|3 pieces|160|6|24|4
Khandvi||Snacks|6 pieces|130|5|14|6
Roasted chana||Snacks|30 g|110|6|18|2
Makhana, roasted|fox nuts|Snacks|1 cup|105|3|20|1
Mixed nuts||Snacks|30 g|180|5|7|16
Almonds|badam|Snacks|10 pieces|70|3|2|6
Peanuts|moongphali|Snacks|30 g|170|8|5|14
Bhujia|namkeen sev|Snacks|30 g|160|4|14|10
Papad, roasted||Snacks|1 piece|40|3|6|0.5
Marie biscuit|biscuits|Snacks|2 pieces|60|1|10|2
Rusk|toast rusk|Snacks|2 pieces|80|2|15|1.5
Maggi noodles|instant noodles|Snacks|1 pack|350|8|50|13
Potato chips|crisps|Snacks|1 small pack|150|2|15|10
Sandwich, veg|vegetable sandwich|Snacks|1 sandwich|250|8|34|9
Gulab jamun||Sweets|1 piece|150|2|22|7
Jalebi||Sweets|2 pieces|150|1|28|5
Rasgulla||Sweets|1 piece|125|3|27|1
Rasmalai||Sweets|1 piece|180|6|20|9
Kheer|rice pudding|Sweets|1 bowl|250|6|38|8
Phirni||Sweets|1 bowl|220|6|34|7
Gajar halwa|carrot halwa|Sweets|1 bowl|300|5|42|13
Sooji halwa|suji halwa|Sweets|1 bowl|280|4|42|11
Zarda|sweet rice|Sweets|1 bowl|300|3|52|9
Besan ladoo|laddu|Sweets|1 piece|190|3|22|10
Barfi|burfi|Sweets|1 piece|120|3|16|5
Kulfi||Sweets|1 piece|200|5|22|10
Falooda||Sweets|1 glass|380|8|60|12
Shahi tukda|double ka meetha|Sweets|1 piece|350|6|45|16
Masala chai|chai doodh patti|Drinks|1 cup|90|2|12|3
Tea, no sugar|chai unsweetened|Drinks|1 cup|50|2|5|2
Green tea||Drinks|1 cup|2|0|0|0
Kashmiri chai|noon chai pink tea|Drinks|1 cup|120|3|12|6
Black coffee||Drinks|1 cup|5|0|1|0
Coffee with milk|filter coffee|Drinks|1 cup|100|3|11|4
Sweet lassi||Drinks|1 glass|250|6|36|8
Mango lassi||Drinks|1 glass|280|6|45|7
Chaas|salted lassi buttermilk|Drinks|1 glass|60|3|5|3
Nimbu pani|lemonade|Drinks|1 glass|90|0|23|0
Sugarcane juice|ganne ka ras|Drinks|1 glass|180|0|45|0
Rooh Afza|sharbat|Drinks|1 glass|120|0|30|0
Coconut water|nariyal pani|Drinks|1 glass|45|0|11|0
Milk, full fat|doodh|Drinks|1 glass|150|8|12|8
Badam milk|almond milk|Drinks|1 glass|200|7|26|7
Mango shake||Drinks|1 glass|300|7|48|9
Banana shake||Drinks|1 glass|250|7|40|7
Sattu drink||Drinks|1 glass|150|8|26|2
Cola|soft drink coke pepsi|Drinks|1 can|140|0|35|0
Orange juice||Drinks|1 glass|110|2|26|0
Protein shake|whey|Drinks|1 scoop|130|24|4|2
Water||Drinks|1 glass|0|0|0|0
Banana|kela|Fruit|1 medium|105|1|27|0.4
Apple|seb|Fruit|1 medium|95|0.5|25|0.3
Mango|aam|Fruit|1 cup sliced|165|1|42|1
Papaya|papita|Fruit|1 cup|60|1|15|0.2
Guava|amrood|Fruit|1 medium|50|2|11|0.5
Orange|santra|Fruit|1 medium|62|1|15|0.2
Watermelon|tarbooz|Fruit|1 cup|46|1|12|0.2
Grapes|angoor|Fruit|1 cup|100|1|27|0.2
Pomegranate|anar|Fruit|1/2 cup|70|1|16|1
Dates|khajoor|Fruit|2 pieces|130|1|35|0.1
Curd|dahi yogurt|Basics|1 bowl|60|3|5|3
Raita||Basics|1 bowl|90|3|8|5
Paneer|cottage cheese|Basics|100 g|265|18|4|20
Ghee|clarified butter|Basics|1 tsp|45|0|0|5
Butter|makhan|Basics|1 tsp|36|0|0|4
Sugar|cheeni|Basics|1 tsp|16|0|4|0
Peanut butter||Basics|1 tbsp|95|4|3|8
Green salad|kachumber|Basics|1 bowl|40|2|8|0.3
Pickle|achar|Basics|1 tsp|15|0|1|1
Chutney|green chutney|Basics|1 tbsp|20|0|3|1
Pizza, margherita||Modern|1 slice|270|11|33|10
Pizza, pepperoni||Modern|1 slice|300|13|33|13
Cheeseburger||Modern|1 burger|520|28|40|26
Chicken burger|zinger burger|Modern|1 burger|480|26|42|22
French fries||Modern|1 medium|380|4|48|19
Fried chicken|broast crispy chicken|Modern|1 piece|290|19|10|19
Chicken nuggets||Modern|6 pieces|270|14|16|16
Shawarma, chicken|chicken roll|Modern|1 roll|450|25|40|20
Chicken wrap||Modern|1 wrap|400|24|38|16
Club sandwich||Modern|1 sandwich|550|28|42|28
Grilled cheese sandwich||Modern|1 sandwich|400|15|34|23
Pasta, red sauce|spaghetti marinara|Modern|1 plate|350|12|60|7
Pasta, white sauce|alfredo creamy pasta|Modern|1 plate|480|15|56|22
Mac and cheese||Modern|1 cup|350|14|38|16
Caesar salad, chicken||Modern|1 bowl|360|28|14|22
Greek salad||Modern|1 bowl|230|6|12|18
Sushi roll||Modern|6 pieces|300|10|50|6
Fried rice, chicken||Modern|1 plate|450|20|60|15
Fried rice, veg||Modern|1 plate|380|8|60|12
Hakka noodles|chowmein|Modern|1 plate|410|10|62|13
Manchurian|veg manchurian gobi|Modern|1 plate|330|7|34|18
Chilli chicken||Modern|1 plate|350|27|16|20
Momos, steamed|dumplings|Modern|6 pieces|210|9|30|6
Momos, fried||Modern|6 pieces|330|10|34|17
Tacos||Modern|1 taco|210|9|21|10
Burrito, chicken||Modern|1 burrito|560|28|65|20
Pancakes||Modern|2 pancakes|220|6|36|5
Waffle||Modern|1 waffle|220|6|30|9
Avocado toast||Modern|1 slice|250|6|22|16
Greek yogurt||Modern|1 cup|130|17|8|1
Smoothie bowl||Modern|1 bowl|300|7|52|8
Croissant||Modern|1 piece|230|5|26|12
Doughnut||Modern|1 piece|250|3|30|13
Chocolate cake||Modern|1 slice|350|4|50|16
Brownie||Modern|1 piece|250|3|32|13
Ice cream||Modern|1 scoop|140|2|17|7
Chocolate bar||Modern|1 bar (45 g)|235|3|26|13
Protein bar||Modern|1 bar|200|20|22|7
Cappuccino||Modern|1 cup|120|6|10|6
Latte||Modern|1 cup|190|10|18|8
Iced coffee, sweet||Modern|1 glass|250|4|40|8
Bubble tea|boba|Modern|1 cup|350|2|65|8
Chicken sweet corn soup||Modern|1 bowl|150|9|18|4
Tomato soup||Modern|1 bowl|110|2|18|4
Hot and sour soup||Modern|1 bowl|100|5|12|3
Grilled fish||Modern|150 g|220|34|0|9
Grilled salmon||Modern|150 g|310|34|0|18
Tuna sandwich||Modern|1 sandwich|350|22|34|14
`;
  const foods = RAW.trim().split('\n').map((line, i) => {
    const [name, aka, cat, serving, kcal, p, c, f] = line.split('|');
    return { id: i, name, aka: aka || '', cat, serving, kcal: +kcal, p: +p, c: +c, f: +f };
  });
  window.FOODS = foods;
  window.FOOD_CATS = ['All', 'Breads', 'Rice', 'Breakfast', 'Dal & Veg', 'Meat & Egg', 'Snacks', 'Sweets', 'Drinks', 'Fruit', 'Basics', 'Modern'];
})();
