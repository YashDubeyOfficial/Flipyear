export type Topic = {
  name: string;
  /** Other words someone may search for. */
  words: string[];
  /** Names used by Apple Vision and by Google ML Kit, in lower case with spaces. */
  labels: string[];
};

const list = (text: string) => text.split(',').map((s) => s.trim());
const topic = (name: string, words: string, labels: string): Topic => ({ name, words: list(words), labels: list(labels) });

/** One set of subjects for both phones, whose recognisers use different names. */
export const TOPICS: Topic[] = [
  topic('Dogs', 'dog, puppy, pup', 'dog, canine, hound, retriever, bulldog, poodle, beagle, husky, corgi, pug, terrier, spaniel, chihuahua, german shepherd, dalmatian, cairn terrier, basset hound, shetland sheepdog'),
  topic('Cats', 'cat, kitten, kitty', 'cat, adult cat, kitten, feline, sphynx, himalayan, pixie-bob, ragdoll'),
  topic('Birds', 'bird', 'bird, gull, pigeon, parrot, duck, swan, owl, peacock, flamingo, penguin, waterfowl, eagle, sparrow'),
  topic('Animals', 'animal, wildlife, zoo, pet', 'horse, cow, elephant, lion, tiger, monkey, deer, giraffe, zebra, sheep, goat, camel, rabbit, cattle, herd, bear, fish, turtle, crocodile, bull, seal, zoo, safari, squirrel, pet'),
  topic('Food', 'food, meal, dinner, lunch, breakfast, dish, eat', 'food, meal, lunch, supper, cuisine, fast food, pizza, hamburger, cheeseburger, hot dog, hotdog, sushi, bento, pasta, rice, curry, biryani, samosa, naan, salad, meat, seafood, vegetable, fruit, bread, couscous, pho, pie, taco, noodles, soup, sandwich, egg, eating'),
  topic('Desserts', 'dessert, sweet, sweets, cake, ice cream', 'cake, birthday cake, wedding cake, cupcake, dessert, ice cream, gelato, chocolate, cookie, candy, donut, pudding, icing, brownie, frozen dessert'),
  topic('Drinks', 'drink, coffee, tea, juice, beer, wine', 'drink, coffee, tea drink, juice, cocktail, beer, wine, red wine, white wine, soda, cola, cappuccino, alcohol, smoothie, milkshake'),
  topic('Beach', 'sea, ocean, coast, sand', 'beach, ocean, shore, sand, island, surfing, surfboard, sandcastle, coral reef, reef'),
  topic('Lakes and rivers', 'lake, river, water, waterfall', 'lake, river, waterfall, creek, dam, waterways, swamp'),
  topic('Mountains', 'mountain, hill, hike, hiking', 'mountain, hill, cliff, canyon, glacier, volcano, hiking, backpacking'),
  topic('Snow', 'winter, ski', 'snow, snowman, skiing, snowboarding, sledding, ice, icicle, blizzard, winter sport, snowball'),
  topic('Forests', 'forest, tree, trees, wood, jungle', 'forest, jungle, tree, palm tree, evergreen, trail, maple tree'),
  topic('Flowers', 'flower, rose, bloom, blossom', 'flower, bouquet, blossom, rose, tulip, sunflower, daisy, lily, orchid, petal, flower arrangement, lotus, marigold, dandelion, dahlia, poppy, carnation, hibiscus'),
  topic('Plants', 'plant, garden, leaf', 'plant, garden, decorative plant, foliage, flowerpot, flora, cactus, houseplant, shrub'),
  topic('Sunsets', 'sunset, sunrise, dusk, dawn', 'sunset, sunset sunrise'),
  topic('Night sky', 'moon, star, stars, night, sky', 'night sky, moon, star, nebula, comet, aurora, celestial body'),
  topic('City', 'city, building, buildings, street, skyline', 'cityscape, skyline, skyscraper, tower, street, bridge, building, road, crosswalk'),
  topic('Landmarks', 'monument, temple, church, castle, palace, museum', 'monument, temple, church, cathedral, mosque, castle, palace, ruins, statue, museum, pyramid, fountain, megalith, dome'),
  topic('Cars', 'car, automobile', 'car, automobile, sportscar, convertible, suv, limousine, van, windshield, bumper'),
  topic('Bikes', 'bike, bicycle, motorcycle, motorbike, scooter', 'motorcycle, bicycle, cycling, scooter, motocross'),
  topic('Trains and planes', 'train, plane, aeroplane, airplane, flight, airport', 'train, train real, train station, airplane, aircraft, airport, airliner, aviation, helicopter, railroad'),
  topic('Boats', 'boat, ship', 'boat, sailboat, cruise ship, yacht, kayak, canoe, speedboat, watercraft, skiff, clipper, rowboat, submarine'),
  topic('Babies and children', 'baby, child, kid, kids, children', 'baby, child'),
  topic('Selfies', 'selfie', 'selfie'),
  topic('Weddings', 'wedding, bride, groom, marriage', 'wedding, bride, groom, marriage, wedding dress, bridesmaid'),
  topic('Parties and festivals', 'party, birthday, celebration, festival, diwali, christmas, holi', 'party, celebration, balloon, fireworks, sparkler, birthday cake, christmas, christmas tree, christmas decoration, carnival, rangoli, pyrotechnics, thanksgiving, hanukkah, disco ball, event'),
  topic('Concerts', 'concert, music, gig, band', 'concert, musician, singer, guitar, piano, drum, musical instrument, orchestra, deejay, nightclub, pop music'),
  topic('Sports', 'sport, football, cricket, gym, match', 'sport, sports, soccer, football, cricket sport, basketball, tennis, badminton, stadium, volleyball, baseball, golf, athletics, gymnastics, marathon, running, workout, rugby, competition, swimming'),
  topic('Clothes', 'clothing, dress, fashion, outfit, shoes, sari', 'dress, wedding dress, gown, sari, shoe, shoes, sneakers, sneaker, high heel, jacket, jeans, outerwear, suit, footwear, tuxedo'),
  topic('Documents', 'document, paper, receipt, bill, passport, id, ticket, note, notes', 'document, printed page, receipt, passport, paper, newspaper, handwriting, whiteboard, menu, book, sticky note, ticket, credit card, web page, diagram, chart'),
];
