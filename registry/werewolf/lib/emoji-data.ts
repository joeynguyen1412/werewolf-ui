// The emoji set EmojiPicker shows by default: a curated list of the emoji people use most in chat, grouped by
// category, each with an English name and a few search words. Pass your own categories to EmojiPicker for a longer
// list or names in another language. One emoji per line: the character, its name, then search words.

export type Emoji = {
  /** The emoji itself: "👍". */
  emoji: string
  /** What screen readers read and the preview shows: "thumbs up". */
  name: string
  /** Extra words that find it in search: ["like", "yes", "agree"]. */
  keywords?: string[]
}

export type EmojiCategory = {
  /** smileys, people, animals, food, activities, travel, objects or symbols pick a built-in icon. */
  id: string
  /** The section heading and the name of its category button: "Smileys". */
  label: string
  emojis: Emoji[]
}

const parse = (lines: string): Emoji[] =>
  lines
    .trim()
    .split("\n")
    .map((line) => {
      const [emoji, name, words = ""] = line.trim().split("|")
      const keywords = words.split(" ").filter(Boolean)
      return keywords.length ? { emoji, name, keywords } : { emoji, name }
    })

const SMILEYS = `
😀|grinning face|happy smile
😃|grinning face with big eyes|happy smile
😄|grinning face with smiling eyes|happy laugh
😁|beaming face|grin happy
😆|laughing face|laugh happy
😅|grinning face with sweat|relief nervous
🤣|rolling on the floor laughing|lol laugh
😂|face with tears of joy|lol laugh cry
🙂|slightly smiling face|smile
🙃|upside down face|silly sarcasm
😉|winking face|wink
😊|smiling face with smiling eyes|blush happy
😇|smiling face with halo|angel innocent
🥰|smiling face with hearts|love adore
😍|heart eyes|love crush
🤩|star struck|wow excited
😘|face blowing a kiss|kiss love
😗|kissing face|kiss
😋|face savoring food|yum tasty
😛|face with tongue|tongue playful
😜|winking face with tongue|playful joke
🤪|zany face|crazy silly
😝|squinting face with tongue|playful
🤑|money mouth face|money rich
🤗|hugging face|hug thanks
🤭|face with hand over mouth|oops giggle
🤫|shushing face|quiet secret
🤔|thinking face|think hmm
🤐|zipper mouth face|secret quiet
🤨|face with raised eyebrow|doubt skeptical
😐|neutral face|meh
😑|expressionless face|blank
😶|face without mouth|silent
😏|smirking face|smirk
😒|unamused face|bored annoyed
🙄|face with rolling eyes|eyeroll annoyed
😬|grimacing face|awkward oops
😌|relieved face|calm relief
😔|pensive face|sad thoughtful
😪|sleepy face|tired
🤤|drooling face|hungry
😴|sleeping face|sleep tired zzz
😷|face with medical mask|sick ill
🤒|face with thermometer|sick fever
🤕|face with head bandage|hurt injured
🤢|nauseated face|sick gross
🤧|sneezing face|sick cold
🥵|hot face|heat sweat
🥶|cold face|freezing
🥴|woozy face|dizzy drunk
😵|dizzy face|dizzy
🤯|exploding head|mind blown shocked
🤠|cowboy hat face|cowboy
🥳|partying face|party celebrate birthday
😎|smiling face with sunglasses|cool
🤓|nerd face|geek smart
🧐|face with monocle|inspect curious
😕|confused face|confused
😟|worried face|worry
🙁|slightly frowning face|sad
😮|face with open mouth|wow surprised
😯|hushed face|surprised
😲|astonished face|shocked wow
😳|flushed face|embarrassed blush
🥺|pleading face|please puppy eyes
😦|frowning face with open mouth|shocked
😨|fearful face|scared afraid
😰|anxious face with sweat|nervous anxious
😥|sad but relieved face|phew
😢|crying face|sad tear
😭|loudly crying face|sob sad cry
😱|face screaming in fear|scream shocked
😖|confounded face|frustrated
😣|persevering face|struggle
😞|disappointed face|sad
😓|downcast face with sweat|tired stress
😩|weary face|tired exhausted
😫|tired face|exhausted
🥱|yawning face|bored tired
😤|face with steam from nose|frustrated proud
😡|pouting face|angry mad
😠|angry face|angry mad
🤬|face with symbols on mouth|swear angry
😈|smiling face with horns|devil mischief
💀|skull|dead lol
💩|pile of poo|poop
🤡|clown face|clown
👻|ghost|halloween boo
👽|alien|ufo
🤖|robot|bot ai
😺|grinning cat|cat happy
😻|smiling cat with heart eyes|cat love
🙈|see no evil monkey|monkey oops shy
🙉|hear no evil monkey|monkey
🙊|speak no evil monkey|monkey secret
`

const PEOPLE = `
👋|waving hand|hello hi bye wave
🤚|raised back of hand|hand
✋|raised hand|stop high five
🖖|vulcan salute|hand
👌|ok hand|okay perfect
🤌|pinched fingers|italian what
🤏|pinching hand|small little
✌️|victory hand|peace two
🤞|crossed fingers|luck hope
🤟|love you gesture|love
🤘|sign of the horns|rock
🤙|call me hand|call shaka
👈|backhand index pointing left|left point
👉|backhand index pointing right|right point
👆|backhand index pointing up|up point
👇|backhand index pointing down|down point
☝️|index pointing up|one point
👍|thumbs up|like yes agree good
👎|thumbs down|dislike no bad
✊|raised fist|fist power
👊|oncoming fist|punch bump
👏|clapping hands|clap bravo applause
🙌|raising hands|hooray celebrate
👐|open hands|hug
🤲|palms up together|pray please
🤝|handshake|deal agree
🙏|folded hands|thanks please pray
✍️|writing hand|write
💅|nail polish|nails
💪|flexed biceps|strong muscle
🧠|brain|smart think
👀|eyes|look see watch
👁️|eye|look see
👄|mouth|lips
👶|baby|child
🧒|child|kid
👦|boy|child
👧|girl|child
🧑|person|adult
👨|man|adult
👩|woman|adult
🧓|older person|old
🧑‍💻|technologist|developer coder computer
🧑‍🎨|artist|designer paint
🧑‍🏫|teacher|school
🧑‍🍳|cook|chef
🙋|person raising hand|question hello
🤷|person shrugging|shrug whatever
🤦|person facepalming|facepalm
🙇|person bowing|sorry thanks
🏃|person running|run hurry
💃|woman dancing|dance party
🕺|man dancing|dance party
👯|people with bunny ears|party friends
🧘|person in lotus position|yoga calm
👨‍👩‍👧|family|parents kids
💑|couple with heart|love
🫶|heart hands|love thanks
`

const ANIMALS = `
🐶|dog face|dog puppy pet
🐱|cat face|cat kitten pet
🐭|mouse face|mouse
🐹|hamster|pet
🐰|rabbit face|bunny
🦊|fox|animal
🐻|bear|animal
🐼|panda|animal
🐨|koala|animal
🐯|tiger face|animal
🦁|lion|animal
🐮|cow face|animal
🐷|pig face|animal
🐸|frog|animal
🐵|monkey face|animal
🐔|chicken|bird
🐧|penguin|bird
🐦|bird|animal
🦆|duck|bird
🦉|owl|bird night
🦄|unicorn|magic
🐝|honeybee|bee
🦋|butterfly|insect
🐌|snail|slow
🐞|lady beetle|ladybug
🐢|turtle|slow
🐍|snake|animal
🐙|octopus|sea
🐬|dolphin|sea
🐳|spouting whale|sea whale
🦈|shark|sea
🐟|fish|sea
🦀|crab|sea
🐘|elephant|animal
🦒|giraffe|animal
🐎|horse|animal
🐕|dog|pet
🐈|cat|pet
🌸|cherry blossom|flower spring
🌹|rose|flower love
🌻|sunflower|flower
🌷|tulip|flower
🌱|seedling|plant grow
🌿|herb|plant leaf
🍀|four leaf clover|luck
🌵|cactus|plant desert
🌲|evergreen tree|tree forest
🍁|maple leaf|autumn fall
🍄|mushroom|plant
🌍|globe showing europe africa|earth world
🌙|crescent moon|night
⭐|star|night favorite
🌟|glowing star|shine special
☀️|sun|sunny weather
⛅|sun behind cloud|weather
🌧️|cloud with rain|rain weather
⛈️|cloud with lightning and rain|storm
❄️|snowflake|snow cold winter
🌈|rainbow|weather
🔥|fire|hot lit
💧|droplet|water
🌊|water wave|sea ocean
`

const FOOD = `
🍏|green apple|fruit
🍎|red apple|fruit
🍐|pear|fruit
🍊|tangerine|orange fruit
🍋|lemon|fruit sour
🍌|banana|fruit
🍉|watermelon|fruit summer
🍇|grapes|fruit
🍓|strawberry|fruit
🫐|blueberries|fruit
🍒|cherries|fruit
🍑|peach|fruit
🥭|mango|fruit
🍍|pineapple|fruit
🥥|coconut|fruit
🥝|kiwi fruit|fruit
🍅|tomato|vegetable
🥑|avocado|fruit
🥦|broccoli|vegetable
🌽|ear of corn|vegetable
🥕|carrot|vegetable
🌶️|hot pepper|spicy
🥔|potato|vegetable
🥐|croissant|bread breakfast
🍞|bread|bakery
🥖|baguette bread|bakery
🧀|cheese wedge|cheese
🥚|egg|breakfast
🍳|cooking|breakfast egg
🥞|pancakes|breakfast
🥓|bacon|breakfast
🍔|hamburger|burger fast food
🍟|french fries|fries
🍕|pizza|food
🌭|hot dog|food
🥪|sandwich|lunch
🌮|taco|mexican
🌯|burrito|mexican
🥗|green salad|healthy
🍝|spaghetti|pasta
🍜|steaming bowl|noodles ramen pho
🍲|pot of food|soup stew
🍛|curry rice|curry
🍣|sushi|japanese
🍱|bento box|lunch
🥟|dumpling|food
🍚|cooked rice|rice
🍙|rice ball|japanese
🍤|fried shrimp|shrimp
🍦|soft ice cream|dessert
🍩|doughnut|donut dessert
🍪|cookie|dessert
🎂|birthday cake|cake party
🍰|shortcake|cake dessert
🧁|cupcake|dessert
🍫|chocolate bar|sweet
🍬|candy|sweet
🍿|popcorn|movie
☕|hot beverage|coffee tea
🍵|teacup without handle|tea
🧋|bubble tea|boba milk tea
🥤|cup with straw|drink soda
🍺|beer mug|beer drink
🍻|clinking beer mugs|cheers
🥂|clinking glasses|cheers celebrate
🍷|wine glass|wine drink
🧃|beverage box|juice
`

const ACTIVITIES = `
⚽|soccer ball|football sport
🏀|basketball|sport
🏈|american football|sport
⚾|baseball|sport
🎾|tennis|sport
🏐|volleyball|sport
🏓|ping pong|table tennis sport
🏸|badminton|sport
⛳|flag in hole|golf
🥊|boxing glove|boxing
🏋️|person lifting weights|gym workout
🚴|person biking|bike cycling
🏊|person swimming|swim
🧗|person climbing|climb
⛷️|skier|ski snow
🏆|trophy|win award
🥇|first place medal|gold winner
🥈|second place medal|silver
🥉|third place medal|bronze
🏅|sports medal|medal
🎖️|military medal|medal
🎉|party popper|party celebrate congrats tada
🎊|confetti ball|party celebrate
🎈|balloon|party birthday
🎁|wrapped gift|present birthday
🎀|ribbon|gift
🎄|christmas tree|holiday
🎃|jack o lantern|halloween
🧧|red envelope|lucky money tet lunar new year
🎮|video game|game play
🕹️|joystick|game
🎲|game die|dice game
🧩|puzzle piece|puzzle
♟️|chess pawn|chess
🎯|direct hit|target goal
🎨|artist palette|art paint design
🎬|clapper board|movie film
🎤|microphone|sing karaoke
🎧|headphone|music listen
🎸|guitar|music
🎹|musical keyboard|piano music
🥁|drum|music
🎷|saxophone|music
🎵|musical note|music
🎶|musical notes|music
📚|books|read study
`

const TRAVEL = `
🚗|automobile|car drive
🚕|taxi|car
🚌|bus|transport
🚑|ambulance|emergency
🚒|fire engine|emergency
🏍️|motorcycle|motorbike
🛵|motor scooter|scooter
🚲|bicycle|bike
🛴|kick scooter|scooter
🚂|locomotive|train
🚆|train|transport
🚇|metro|subway
✈️|airplane|plane flight travel
🛫|airplane departure|flight
🛬|airplane arrival|flight
🚀|rocket|launch space ship
🛸|flying saucer|ufo
🚁|helicopter|transport
⛵|sailboat|boat
🚢|ship|boat cruise
⚓|anchor|sea
⛽|fuel pump|gas
🚦|vertical traffic light|traffic
🗺️|world map|map travel
🧭|compass|direction
🏔️|snow capped mountain|mountain
⛰️|mountain|hike
🏕️|camping|tent
🏖️|beach with umbrella|beach summer
🏝️|desert island|island vacation
🏠|house|home
🏡|house with garden|home
🏢|office building|office work
🏥|hospital|health
🏦|bank|money
🏨|hotel|travel
🏫|school|education
🏛️|classical building|museum
⛪|church|religion
🗼|tokyo tower|tower
🗽|statue of liberty|new york
🎡|ferris wheel|fun
🎢|roller coaster|fun
🌆|cityscape at dusk|city
🌃|night with stars|city night
🌅|sunrise|morning
`

const OBJECTS = `
⌚|watch|time
📱|mobile phone|phone
💻|laptop|computer work
⌨️|keyboard|computer type
🖥️|desktop computer|computer
🖨️|printer|print
🖱️|computer mouse|click
💾|floppy disk|save
💿|optical disk|cd
📷|camera|photo
📹|video camera|video record
🎥|movie camera|film
📞|telephone receiver|call phone
☎️|telephone|call
📺|television|tv
📻|radio|music
⏰|alarm clock|time wake
⏳|hourglass not done|time wait
🔋|battery|power
🔌|electric plug|power
💡|light bulb|idea
🔦|flashlight|light
🕯️|candle|light
💸|money with wings|spend expensive
💵|dollar banknote|money cash
💳|credit card|pay money
💎|gem stone|diamond
🔧|wrench|tool fix
🔨|hammer|tool build
🛠️|hammer and wrench|tools settings
⚙️|gear|settings
🔩|nut and bolt|tool
🧲|magnet|attract
🔫|water pistol|toy
💣|bomb|boom
🔪|kitchen knife|cut
🛡️|shield|security protect
🔑|key|password lock
🗝️|old key|key
🔒|locked|lock secure private
🔓|unlocked|open
🚪|door|exit
🛏️|bed|sleep
🛋️|couch and lamp|sofa home
🧸|teddy bear|toy
🖼️|framed picture|art photo
🛒|shopping cart|shop buy
🎒|backpack|school bag
👓|glasses|eyewear
👕|t shirt|clothes
👗|dress|clothes
👟|running shoe|shoe sneaker
👑|crown|king queen
💼|briefcase|work job
📁|file folder|folder
📂|open file folder|folder
📄|page facing up|document
📃|page with curl|document
📊|bar chart|chart stats
📈|chart increasing|growth up stats
📉|chart decreasing|down stats
📋|clipboard|list
📌|pushpin|pin
📍|round pushpin|location pin
📎|paperclip|attach attachment
✂️|scissors|cut
🖊️|pen|write
✏️|pencil|write edit
📝|memo|note write
📅|calendar|date schedule
📆|tear off calendar|date
🗓️|spiral calendar|date schedule
📧|e mail|email mail
✉️|envelope|mail letter
📨|incoming envelope|mail
📦|package|box delivery
📢|loudspeaker|announcement
📣|megaphone|announcement
🔔|bell|notification alert
🔕|bell with slash|mute silent
🔍|magnifying glass tilted left|search find
🔗|link|url chain
🧪|test tube|science test
🔬|microscope|science
💊|pill|medicine
🩺|stethoscope|doctor health
`

const SYMBOLS = `
❤️|red heart|love like
🧡|orange heart|love
💛|yellow heart|love
💚|green heart|love
💙|blue heart|love
💜|purple heart|love
🖤|black heart|love
🤍|white heart|love
🤎|brown heart|love
💔|broken heart|sad heartbreak
❣️|heart exclamation|love
💕|two hearts|love
💞|revolving hearts|love
💓|beating heart|love
💗|growing heart|love
💖|sparkling heart|love
💘|heart with arrow|love cupid
💝|heart with ribbon|love gift
💯|hundred points|perfect score 100
💢|anger symbol|angry
💥|collision|boom
💫|dizzy|star
💦|sweat droplets|water
💨|dashing away|fast
💬|speech balloon|chat comment message
💭|thought balloon|think
💤|zzz|sleep
✨|sparkles|magic new shine
⚡|high voltage|lightning fast
✅|check mark button|done yes ok
☑️|check box with check|done
✔️|check mark|done yes
❌|cross mark|no wrong delete
❎|cross mark button|no
➕|plus|add
➖|minus|remove
❓|red question mark|question
❗|red exclamation mark|important warning
‼️|double exclamation mark|important
⚠️|warning|caution alert
🚫|prohibited|no forbidden
⛔|no entry|stop
🆗|ok button|okay
🆕|new button|new
🆒|cool button|cool
🆓|free button|free
🔴|red circle|circle
🟠|orange circle|circle
🟡|yellow circle|circle
🟢|green circle|circle online
🔵|blue circle|circle
🟣|purple circle|circle
⚫|black circle|circle
⚪|white circle|circle
🔶|large orange diamond|shape
🔷|large blue diamond|shape
🔺|red triangle pointed up|shape
🔻|red triangle pointed down|shape
▶️|play button|play
⏸️|pause button|pause
⏹️|stop button|stop
⏩|fast forward button|forward
🔁|repeat button|repeat loop
🔄|counterclockwise arrows button|refresh sync
⬆️|up arrow|up
⬇️|down arrow|down
⬅️|left arrow|left back
➡️|right arrow|right next
↩️|right arrow curving left|reply return
#️⃣|keycap number sign|hash
🔢|input numbers|numbers
🔤|input latin letters|abc letters
ℹ️|information|info
🏁|chequered flag|finish race
🚩|triangular flag|flag report
🏳️|white flag|surrender
`

/** The built-in categories, in the order the picker shows them. */
export const EMOJI_CATEGORIES: EmojiCategory[] = [
  { id: "smileys", label: "Smileys", emojis: parse(SMILEYS) },
  { id: "people", label: "People", emojis: parse(PEOPLE) },
  { id: "animals", label: "Animals and nature", emojis: parse(ANIMALS) },
  { id: "food", label: "Food and drink", emojis: parse(FOOD) },
  { id: "activities", label: "Activities", emojis: parse(ACTIVITIES) },
  { id: "travel", label: "Travel and places", emojis: parse(TRAVEL) },
  { id: "objects", label: "Objects", emojis: parse(OBJECTS) },
  { id: "symbols", label: "Symbols", emojis: parse(SYMBOLS) },
]

/** The quick reactions a message offers first. */
export const QUICK_REACTIONS = ["👍", "❤️", "😂", "😮", "😢", "🙏"]
