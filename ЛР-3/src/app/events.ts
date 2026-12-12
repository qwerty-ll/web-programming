export const categories = ['Концерты', 'Выставки', 'Театр', 'Цирк'] as const;
export const catalogPeriod = { start: '2026-11-20', end: '2026-11-30' };
export const weekend = { start: '2026-11-21', end: '2026-11-22' };

export interface CityEvent {
  id: string;
  title: string;
  category: typeof categories[number];
  date: string;
  endDate?: string;
  time?: string;
  venue: string;
  address: string;
  price?: number;
  image: string;
  poster?: boolean;
  imageSource?: string;
  source: string;
  tickets?: string;
  description: string;
}

const circus = {
  title: 'Тигры на земле и в воздухе',
  category: 'Цирк',
  venue: 'Костромской государственный цирк',
  address: 'просп. Мира, 26',
  price: 1300,
  image: 'tigry.webp',
  poster: true,
  source: 'https://www.visit-kostroma.ru/kuda-skhodit/sobytiya/tsirkovoe-predstavlenie-tigry-na-zemle-i-v-vozdukhe-1/',
  tickets: 'https://www.circus-kostroma.ru/',
  description: 'Цирковая программа с участием Ярослава Запашного. В программе — номера с тиграми, воздушные гимнасты, акробаты и жонглёры.'
} satisfies Omit<CityEvent, 'id' | 'date' | 'time'>;

export const events: readonly CityEvent[] = [
  {
    id: 'beshenye-dengi',
    title: 'Бешеные деньги',
    category: 'Театр',
    date: '2026-11-20',
    time: '18:00',
    venue: 'Драмтеатр им. Островского',
    address: 'просп. Мира, 9',
    image: 'beshenye-dengi.webp',
    source: 'https://kostromadrama.ru/performances/107',
    tickets: 'https://quicktickets.ru/kostromskoj-dramaticheskij-teatr-ostrovskogo/s3897?minHall=1',
    description: 'Комедия Александра Островского в двух действиях. Провинциал Савва Васильков влюбляется в Лидию Чебоксарову и оказывается в кругу людей, для которых деньги значат больше чувств. Постановка Елены Сафоновой.'
  },
  { ...circus, id: 'tigry-21', date: '2026-11-21', time: '16:00' },
  {
    id: 'razvod-po-italyanski',
    title: 'Развод по-итальянски',
    category: 'Театр',
    date: '2026-11-21',
    time: '18:00',
    venue: 'Драмтеатр им. Островского',
    address: 'просп. Мира, 9',
    image: 'razvod-po-italyanski.webp',
    source: 'https://kostromadrama.ru/performances/117',
    tickets: 'https://quicktickets.ru/kostromskoj-dramaticheskij-teatr-ostrovskogo/s3898?minHall=1',
    description: 'Постановка Елены Сафоновой по пьесе Эдуардо Де Филиппо «Филумена Мартурано». Филумена добивается брака с Доменико Сориано, и ему предстоит пересмотреть свои представления о семье.'
  },
  { ...circus, id: 'tigry-22', date: '2026-11-22', time: '12:00' },
  {
    id: 'cagmo-michael-jackson',
    title: 'Симфония Майкла Джексона при свечах',
    category: 'Концерты',
    date: '2026-11-27',
    time: '19:00',
    venue: 'Дом музыки Павла Герштейна',
    address: 'ул. Никитская, 96',
    price: 1900,
    image: 'cagmo.webp',
    poster: true,
    source: 'https://cagmo.ru/c/mjs-kst-26-11-27-19',
    description: 'Оркестр CAGMO исполняет музыку Майкла Джексона в оркестровых аранжировках при свете свечей. В составе программы — струнные, фортепиано, ударные, флейта и электрогитара.'
  },
  {
    id: 'den-rozhdeniya-orkestra',
    title: 'С днём рождения, оркестр!',
    category: 'Концерты',
    date: '2026-11-28',
    time: '17:00',
    venue: 'Государственная филармония',
    address: 'ул. Советская, 58',
    price: 800,
    image: 'orkestr.webp',
    imageSource: 'https://visit-kostroma.ru/kuda-skhodit/razvlecheniya/filarmoniya/',
    source: 'https://quicktickets.ru/kostroma-filarmoniya/e1788',
    tickets: 'https://quicktickets.ru/kostroma-filarmoniya/s3245',
    description: 'Праздничный концерт Костромского государственного оркестра народных инструментов и солистов филармонии. Программа из двух отделений рассчитана на 90 минут.'
  },
  {
    id: 'neuvyadayushchaya-flora',
    title: 'Неувядающая флора',
    category: 'Выставки',
    date: '2026-10-06',
    endDate: '2026-11-30',
    venue: 'Музей природы',
    address: 'ул. Молочная гора, 3',
    price: 200,
    image: 'flora.webp',
    source: 'https://www.visit-kostroma.ru/kuda-skhodit/sobytiya/vystavka-mnogolikiy-gerbariy/',
    description: 'Заключительная выставка музейного цикла «Ботаника». Рядом с гербариями из фондов музея представлены цветы, листья и плоды из фарфора, металла и эмали.'
  }
];

const dateFormatter = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'long',
  weekday: 'short',
  timeZone: 'UTC'
});

const endDateFormatter = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC'
});

const priceFormatter = new Intl.NumberFormat('ru-RU');

export function eventDate(event: CityEvent): string {
  return event.endDate
    ? `До ${endDateFormatter.format(new Date(event.endDate))}`
    : dateFormatter.format(new Date(event.date));
}

export function eventPrice(price?: number): string {
  if (price === undefined) return 'Цена на сайте театра';
  return price === 0 ? 'Бесплатно' : `от ${priceFormatter.format(price)} ₽`;
}

export function runsDuring(event: CityEvent, start: string, end = start): boolean {
  return event.date <= end && (event.endDate ?? event.date) >= start;
}
