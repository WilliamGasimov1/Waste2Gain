import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Pressable,
  Platform,
  ScrollView,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

type Tab = 'Hem' | 'Kyl' | 'Recept' | 'Historik' | 'Profil';
type Screen = 'tabs' | 'detail' | 'cooking' | 'add' | 'done';
type PantryItem = { id: string; name: string; amount: number; unit: string; icon: string };
type RecipeIngredient = { name: string; amount: number; unit: string };
type Recipe = {
  id: string;
  name: string;
  description: string;
  minutes: number;
  kcal: number;
  image: string;
  ingredients: RecipeIngredient[];
  steps: string[];
};
type CookedMeal = { id: string; recipeId: string; cookedAt: string; portions: number };

const STORAGE_KEYS = {
  pantry: '@svingott/pantry',
  history: '@svingott/history',
  favorites: '@svingott/favorites',
};

const INITIAL_PANTRY: PantryItem[] = [];

const RECIPES: Recipe[] = [
  {
    id: 'pasta',
    name: 'Krämig kycklingpasta',
    description: 'En modern klassiker med vitlök och grädde.',
    minutes: 25,
    kcal: 650,
    image: 'https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&w=1000&q=85',
    ingredients: [
      { name: 'Kycklingfilé', amount: 200, unit: 'g' },
      { name: 'Pasta', amount: 250, unit: 'g' },
      { name: 'Ost block', amount: 100, unit: 'g' },
      { name: 'Smör', amount: 20, unit: 'g' },
      { name: 'Lök', amount: 1, unit: 'st' },
      { name: 'Grädde', amount: 200, unit: 'ml' },
      { name: 'Vitlök', amount: 1, unit: 'st' },
    ],
    steps: [
      'Koka pastan enligt förpackningens anvisningar. Salta vattnet ordentligt.',
      'Skär kycklingen i bitar och stek gyllene i smör. Krydda med salt och peppar.',
      'Fräs lök och vitlök. Häll i grädden och låt såsen sjuda i några minuter.',
      'Vänd ner pastan och riv över ost. Smaka av och servera direkt.',
    ],
  },
  {
    id: 'toast',
    name: 'Ost & ägg toast',
    description: 'Krispig toast med smält ost och ett perfekt stekt ägg.',
    minutes: 10,
    kcal: 420,
    image: 'https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=1000&q=85',
    ingredients: [
      { name: 'Ägg', amount: 2, unit: 'st' },
      { name: 'Ost block', amount: 50, unit: 'g' },
      { name: 'Smör', amount: 15, unit: 'g' },
      { name: 'Bröd', amount: 2, unit: 'st' },
    ],
    steps: [
      'Hetta upp en stekpanna på medelvärme.',
      'Stek äggen i lite smör och krydda lätt.',
      'Lägg ost mellan brödskivorna och stek toasten gyllene.',
      'Servera toasten varm med det nystekta ägget.',
    ],
  },
  {
    id: 'soup',
    name: 'Tomatsoppa',
    description: 'Len tomatsoppa med lök och en skvätt grädde.',
    minutes: 30,
    kcal: 380,
    image: 'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=1000&q=85',
    ingredients: [
      { name: 'Tomater', amount: 4, unit: 'st' },
      { name: 'Lök', amount: 1, unit: 'st' },
      { name: 'Smör', amount: 20, unit: 'g' },
      { name: 'Mjölk', amount: 200, unit: 'ml' },
    ],
    steps: [
      'Hacka lök och tomater grovt.',
      'Fräs löken mjuk i smör och lägg i tomaterna.',
      'Tillsätt mjölk och låt sjuda i 15 minuter.',
      'Mixa soppan slät och smaka av med salt och peppar.',
    ],
  },
  {
    id: 'tacos',
    name: 'Fredagstacos',
    description: 'En färgglad favorit med allt det goda på bordet.',
    minutes: 20,
    kcal: 580,
    image: 'https://images.unsplash.com/photo-1551504734-5ee1c4a1479b?auto=format&fit=crop&w=1000&q=85',
    ingredients: [
      { name: 'Kycklingfilé', amount: 300, unit: 'g' },
      { name: 'Tomater', amount: 2, unit: 'st' },
      { name: 'Ost block', amount: 80, unit: 'g' },
      { name: 'Lök', amount: 1, unit: 'st' },
      { name: 'Tortillabröd', amount: 4, unit: 'st' },
      { name: 'Tacokrydda', amount: 15, unit: 'g' },
    ],
    steps: [
      'Skär kycklingen i små bitar och stek med tacokryddan.',
      'Hacka tomater och lök till en snabb salsa.',
      'Värm tortillabröden och riv osten.',
      'Ställ fram allt och bygg dina tacos vid bordet.',
    ],
  },
  {
    id: 'lasagne',
    name: 'Krämig kycklinglasagne',
    description: 'Vardagslasagne med kyckling, krämig sås och gyllene ostyta.',
    minutes: 50,
    kcal: 720,
    image: 'https://images.unsplash.com/photo-1574894709920-11b28e7367e3?auto=format&fit=crop&w=1000&q=85',
    ingredients: [
      { name: 'Kycklingfilé', amount: 300, unit: 'g' },
      { name: 'Ost block', amount: 150, unit: 'g' },
      { name: 'Mjölk', amount: 300, unit: 'ml' },
      { name: 'Smör', amount: 30, unit: 'g' },
      { name: 'Lasagneplattor', amount: 8, unit: 'st' },
    ],
    steps: [
      'Sätt ugnen på 200 grader och förbered en ugnsform.',
      'Stek kycklingen i bitar och gör en enkel ostsås.',
      'Varva lasagneplattor, fyllning och sås i formen.',
      'Grädda i 30 minuter och låt lasagnen vila före servering.',
    ],
  },
];

const TABS: { label: Tab; icon: keyof typeof Ionicons.glyphMap }[] = [
  { label: 'Hem', icon: 'home-outline' },
  { label: 'Kyl', icon: 'file-tray-stacked-outline' },
  { label: 'Recept', icon: 'restaurant-outline' },
  { label: 'Historik', icon: 'time-outline' },
  { label: 'Profil', icon: 'person-outline' },
];

function IconButton({
  name,
  onPress,
  label,
}: {
  name: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  label: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className="h-11 w-11 items-center justify-center rounded-full bg-white"
    >
      <Ionicons name={name} size={21} color="#253630" />
    </Pressable>
  );
}

function GreenButton({
  label,
  onPress,
  icon,
}: {
  label: string;
  onPress: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="min-h-[50px] flex-row items-center justify-center gap-2 rounded-2xl bg-leaf px-5"
    >
      <Text className="text-[15px] font-bold text-white">{label}</Text>
      {icon ? <Ionicons name={icon} size={18} color="white" /> : null}
    </Pressable>
  );
}

function SectionTitle({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View className="mb-3 mt-7 flex-row items-center justify-between">
      <Text className="text-[18px] font-extrabold text-ink">{title}</Text>
      {action ? (
        <Pressable onPress={onAction} accessibilityRole="button">
          <Text className="text-[13px] font-bold text-leaf">{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function RecipeCard({
  recipe,
  available,
  onPress,
  compact = false,
}: {
  recipe: Recipe;
  available: number;
  onPress: () => void;
  compact?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className={`mb-3 overflow-hidden rounded-[22px] border border-[#e9ebe5] bg-white ${compact ? 'flex-row p-2' : ''}`}
    >
      <Image
        source={{ uri: recipe.image }}
        accessibilityLabel={recipe.name}
        className={compact ? 'h-[92px] w-[96px] rounded-2xl' : 'h-[175px] w-full'}
        resizeMode="cover"
      />
      <View className={compact ? 'flex-1 justify-center px-3' : 'px-4 py-3'}>
        <View className="flex-row items-start justify-between gap-2">
          <Text numberOfLines={1} className="flex-1 text-[15px] font-extrabold text-ink">
            {recipe.name}
          </Text>
          <View className="flex-row items-center gap-1">
            <Ionicons name="star" size={13} color="#e9a736" />
            <Text className="text-[11px] font-semibold text-ink">4.8</Text>
          </View>
        </View>
        <Text className="mt-1 text-[12px] text-[#76827c]">
          {recipe.minutes} min <Text className="text-[#b4bdb8]"> · </Text> {recipe.kcal} kcal
        </Text>
        <View className="mt-2 flex-row items-center gap-1">
          <Ionicons name={available === recipe.ingredients.length ? 'checkmark-circle' : 'alert-circle'} size={14} color={available === recipe.ingredients.length ? '#3b9579' : '#df6655'} />
          <Text className={`text-[11px] font-semibold ${available === recipe.ingredients.length ? 'text-leaf' : 'text-[#df6655]'}`}>
            {available}/{recipe.ingredients.length} ingredienser hemma
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

export default function SvinGottApp() {
  const [tab, setTab] = useState<Tab>('Hem');
  const [screen, setScreen] = useState<Screen>('tabs');
  const [selectedRecipeId, setSelectedRecipeId] = useState('pasta');
  const [pantry, setPantry] = useState(INITIAL_PANTRY);
  const [history, setHistory] = useState<CookedMeal[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('Alla');
  const [step, setStep] = useState(0);
  const [portions, setPortions] = useState(2);
  const [ingredientName, setIngredientName] = useState('');
  const [ingredientAmount, setIngredientAmount] = useState('200');
  const [ingredientUnit, setIngredientUnit] = useState('g');
  const [ingredientError, setIngredientError] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const selectedRecipe = RECIPES.find((recipe) => recipe.id === selectedRecipeId) ?? RECIPES[0];
  const filteredRecipes = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase('sv-SE');
    return RECIPES.filter((recipe) => {
      const matchesQuery = recipe.name.toLocaleLowerCase('sv-SE').includes(normalizedQuery)
        || recipe.ingredients.some((ingredient) => ingredient.name.toLocaleLowerCase('sv-SE').includes(normalizedQuery));
      const matchesFilter = filter === 'Alla'
        || (filter === 'Kan laga nu' && availableCount(recipe) === recipe.ingredients.length)
        || (filter === 'Under 30 min' && recipe.minutes < 30);
      return matchesQuery && matchesFilter;
    });
  }, [filter, pantry, query]);

  useEffect(() => {
    void (async () => {
      try {
        const entries = await AsyncStorage.multiGet(Object.values(STORAGE_KEYS));
        const stored = Object.fromEntries(entries);
        if (stored[STORAGE_KEYS.pantry]) setPantry(JSON.parse(stored[STORAGE_KEYS.pantry] as string));
        if (stored[STORAGE_KEYS.history]) setHistory(JSON.parse(stored[STORAGE_KEYS.history] as string));
        if (stored[STORAGE_KEYS.favorites]) setFavorites(JSON.parse(stored[STORAGE_KEYS.favorites] as string));
      } catch {
        setPantry(INITIAL_PANTRY);
      } finally {
        setHydrated(true);
      }
    })();
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    void AsyncStorage.multiSet([
      [STORAGE_KEYS.pantry, JSON.stringify(pantry)],
      [STORAGE_KEYS.history, JSON.stringify(history)],
      [STORAGE_KEYS.favorites, JSON.stringify(favorites)],
    ]).catch(() => undefined);
  }, [favorites, hydrated, history, pantry]);

  function availableCount(recipe: Recipe) {
    return recipe.ingredients.filter((ingredient) => {
      const item = pantry.find((entry) => entry.name.toLocaleLowerCase('sv-SE') === ingredient.name.toLocaleLowerCase('sv-SE'));
      return item && item.unit === ingredient.unit && item.amount >= ingredient.amount;
    }).length;
  }

  function openRecipe(recipe: Recipe) {
    setSelectedRecipeId(recipe.id);
    setPortions(2);
    setScreen('detail');
  }

  function addIngredient() {
    const name = ingredientName.trim();
    const amount = Number(ingredientAmount.replace(',', '.'));
    if (!name) {
      setIngredientError('Skriv namnet på råvaran.');
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      setIngredientError('Ange en mängd som är större än noll.');
      return;
    }
    const unit = ingredientUnit === 'kg' ? 'g' : ingredientUnit === 'l' ? 'ml' : ingredientUnit;
    const normalizedAmount = ingredientUnit === 'kg' || ingredientUnit === 'l' ? amount * 1000 : amount;
    const id = `${name.toLocaleLowerCase('sv-SE').replace(/[^a-zåäö0-9]+/g, '-')}-${unit}`;
    setPantry((items) => {
      const existing = items.find((item) => item.name.toLocaleLowerCase('sv-SE') === name.toLocaleLowerCase('sv-SE') && item.unit === unit);
      if (existing) return items.map((item) => item.id === existing.id ? { ...item, amount: item.amount + normalizedAmount } : item);
      return [...items, { id, name, amount: normalizedAmount, unit, icon: '🥬' }];
    });
    setIngredientName('');
    setIngredientError(null);
    setScreen('tabs');
    setTab('Kyl');
  }

  function clearHistory() {
    Alert.alert('Rensa historik?', 'Detta tar bort lagad mat från den här telefonen.', [
      { text: 'Avbryt', style: 'cancel' },
      { text: 'Rensa', style: 'destructive', onPress: () => setHistory([]) },
    ]);
  }

  function clearPantry() {
    Alert.alert('Töm kylskåpet?', 'Alla sparade råvaror tas bort från den här telefonen.', [
      { text: 'Avbryt', style: 'cancel' },
      { text: 'Töm kylskåpet', style: 'destructive', onPress: () => setPantry([]) },
    ]);
  }

  function completeRecipe() {
    setPantry((items) => items.map((item) => {
      const used = selectedRecipe.ingredients.find((ingredient) => ingredient.name.toLocaleLowerCase('sv-SE') === item.name.toLocaleLowerCase('sv-SE') && ingredient.unit === item.unit);
      return used ? { ...item, amount: Math.max(0, item.amount - used.amount * portions / 2) } : item;
    }));
    setHistory((items) => [{
      id: `${Date.now()}`,
      recipeId: selectedRecipe.id,
      cookedAt: new Date().toISOString(),
      portions,
    }, ...items]);
    setScreen('done');
  }

  function toggleFavorite() {
    setFavorites((items) => items.includes(selectedRecipe.id)
      ? items.filter((id) => id !== selectedRecipe.id)
      : [...items, selectedRecipe.id]);
  }

  function goToTab(nextTab: Tab) {
    setTab(nextTab);
    setScreen('tabs');
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView className="flex-1 bg-paper" edges={['top', 'bottom']}>
        {hydrated ? <>
      <StatusBar style="dark" />
      {screen === 'tabs' ? (
        <>
          <View className="flex-1">
            {tab === 'Hem' ? <HomeScreen pantry={pantry} getAvailability={availableCount} onRecipe={openRecipe} onTab={goToTab} /> : null}
            {tab === 'Kyl' ? <FridgeScreen pantry={pantry} onAdd={() => setScreen('add')} onAmountChange={setPantry} /> : null}
            {tab === 'Recept' ? <RecipesScreen query={query} setQuery={setQuery} filter={filter} setFilter={setFilter} recipes={filteredRecipes} getAvailability={availableCount} onRecipe={openRecipe} /> : null}
            {tab === 'Historik' ? <HistoryScreen history={history} onRecipe={openRecipe} /> : null}
            {tab === 'Profil' ? <ProfileScreen pantryCount={pantry.length} favorites={favorites.length} onClearHistory={clearHistory} onClearPantry={clearPantry} /> : null}
          </View>
          <BottomNav active={tab} onSelect={goToTab} />
        </>
      ) : null}
      {screen === 'detail' ? (
        <RecipeDetailScreen
          recipe={selectedRecipe}
          pantry={pantry}
          portions={portions}
          setPortions={setPortions}
          favorite={favorites.includes(selectedRecipe.id)}
          onFavorite={toggleFavorite}
          onBack={() => setScreen('tabs')}
          onCook={() => { setStep(0); setScreen('cooking'); }}
          onAdd={() => setScreen('add')}
        />
      ) : null}
      {screen === 'cooking' ? (
        <CookingScreen
          recipe={selectedRecipe}
          step={step}
          setStep={setStep}
          onBack={() => setScreen('detail')}
          onComplete={completeRecipe}
        />
      ) : null}
      {screen === 'add' ? (
        <AddIngredientScreen
          name={ingredientName}
          setName={setIngredientName}
          amount={ingredientAmount}
          setAmount={setIngredientAmount}
          unit={ingredientUnit}
          setUnit={setIngredientUnit}
            error={ingredientError}
          onBack={() => setScreen(tab === 'Kyl' ? 'tabs' : 'detail')}
          onAdd={addIngredient}
        />
      ) : null}
      {screen === 'done' ? <CompletionScreen recipe={selectedRecipe} onHistory={() => goToTab('Historik')} onHome={() => goToTab('Hem')} /> : null}
        </> : <View className="flex-1 items-center justify-center"><ActivityIndicator color="#3b9579" /><Text className="mt-3 text-[13px] text-[#77837c]">Läser ditt kylskåp...</Text></View>}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

function HomeScreen({
  pantry,
  getAvailability,
  onRecipe,
  onTab,
}: {
  pantry: PantryItem[];
  getAvailability: (recipe: Recipe) => number;
  onRecipe: (recipe: Recipe) => void;
  onTab: (tab: Tab) => void;
}) {
  const { width } = useWindowDimensions();
  const featured = RECIPES[0];
  return (
    <ScrollView className="flex-1 px-5" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 26 }}>
      <View className="mb-5 mt-3 flex-row items-center justify-between">
        <View className="min-w-0 flex-1 pr-2">
          <Text className="text-[13px] font-medium text-[#77837c]">God eftermiddag 👋</Text>
          <Text className="mt-1 font-black leading-7 text-ink" style={{ fontSize: width < 375 ? 21 : 24 }}>Vad ska vi laga idag?</Text>
        </View>
        <View className="h-11 w-11 items-center justify-center rounded-full bg-mist">
          <Text className="text-[22px]">🥬</Text>
        </View>
      </View>

      <View className="flex-row gap-3">
        <ShortcutCard title="Din kyl" detail={`${pantry.length} ingredienser`} icon="file-tray-stacked-outline" onPress={() => onTab('Kyl')} />
        <ShortcutCard title="Recept du kan laga" detail={`${RECIPES.filter((recipe) => getAvailability(recipe) === recipe.ingredients.length).length} recept matchar`} icon="restaurant-outline" onPress={() => onTab('Recept')} />
      </View>
      <View className="mt-4">
        <GreenButton label="Se vad du kan laga" icon="arrow-forward" onPress={() => onTab('Recept')} />
      </View>

      <SectionTitle title="🔥 Populärt just nu" action="Visa alla" onAction={() => onTab('Recept')} />
      <RecipeCard recipe={featured} available={getAvailability(featured)} onPress={() => onRecipe(featured)} />

      <SectionTitle title="Snabbt och gott" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mr-5">
        {RECIPES.slice(1, 4).map((recipe) => (
          <Pressable key={recipe.id} onPress={() => onRecipe(recipe)} className="mr-3 w-[190px] overflow-hidden rounded-[20px] border border-[#e9ebe5] bg-white">
            <Image source={{ uri: recipe.image }} className="h-[110px] w-full" resizeMode="cover" />
            <View className="p-3">
              <Text numberOfLines={1} className="font-extrabold text-ink">{recipe.name}</Text>
              <Text className="mt-1 text-[12px] text-[#76827c]">{recipe.minutes} min · {recipe.kcal} kcal</Text>
            </View>
          </Pressable>
        ))}
      </ScrollView>
    </ScrollView>
  );
}

function ShortcutCard({ title, detail, icon, onPress }: { title: string; detail: string; icon: keyof typeof Ionicons.glyphMap; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} className="min-h-[104px] flex-1 rounded-[20px] border border-[#eceee8] bg-white p-4">
      <View className="mb-3 h-8 w-8 items-center justify-center rounded-xl bg-mist">
        <Ionicons name={icon} size={17} color="#3b9579" />
      </View>
      <Text className="text-[13px] font-extrabold text-ink">{title}</Text>
      <Text className="mt-1 text-[11px] text-[#849089]">{detail}</Text>
    </Pressable>
  );
}

function FridgeScreen({ pantry, onAdd, onAmountChange }: { pantry: PantryItem[]; onAdd: () => void; onAmountChange: (items: PantryItem[]) => void }) {
  function amountStep(item: PantryItem) {
    return item.unit === 'st' ? 1 : item.unit === 'l' ? 0.1 : 50;
  }

  return (
    <ScrollView className="flex-1 px-5" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 28 }}>
      <View className="mb-4 mt-3 flex-row items-start justify-between">
        <View>
          <Text className="text-[13px] text-[#77837c]">Fyllt med bra grejer</Text>
          <Text className="mt-1 text-[24px] font-black text-ink">Mitt kylskåp</Text>
        </View>
        <View className="rounded-full bg-mist px-3 py-2"><Text className="text-[12px] font-bold text-leaf">{pantry.length} råvaror</Text></View>
      </View>

      <View className="rounded-[26px] border-[5px] border-[#b9d4ce] bg-[#eaf3ef] p-2">
        {(() => {
          const dairy = pantry.filter((item) => ['Mjölk', 'Ost block', 'Smör', 'Ägg', 'Grädde'].includes(item.name));
          const produce = pantry.filter((item) => ['Tomater', 'Lök', 'Vitlök'].includes(item.name));
          const protein = pantry.filter((item) => ['Kycklingfilé', 'Pasta'].includes(item.name));
          const categorizedIds = new Set([...dairy, ...produce, ...protein].map((item) => item.id));
          const shelves = [
            { category: 'Mejeri', items: dairy },
            { category: 'Grönt', items: produce },
            { category: 'Protein', items: protein },
            { category: 'Övrigt', items: pantry.filter((item) => !categorizedIds.has(item.id)) },
          ].filter((shelf) => shelf.items.length > 0 || pantry.length === 0);
          return shelves.map(({ category, items }, index) => (
            <View key={category} className={`min-h-[76px] flex-row flex-wrap items-center gap-2 px-2 py-3 ${index < 2 ? 'border-b-[3px] border-[#a5d2c5]' : ''}`}>
              {items.map((item) => (
                <View key={item.id} className="items-center rounded-xl border border-[#dce7e3] bg-white px-3 py-2">
                  <Text className="text-[21px]">{item.icon}</Text>
                  <Text className="mt-1 text-[9px] font-bold text-ink">{item.name}</Text>
                </View>
              ))}
              {items.length === 0 ? <Text className="text-[11px] text-[#87958e]">{category} är tomt</Text> : null}
            </View>
          ));
        })()}
      </View>

      {pantry.length === 0 ? (
        <View className="mt-5 rounded-[20px] border border-[#e9ebe5] bg-white p-5">
          <Text className="text-[15px] font-extrabold text-ink">Ditt kylskåp är tomt</Text>
          <Text className="mb-4 mt-1 text-[12px] leading-5 text-[#77837c]">Lägg till det du har hemma. Mängderna sparas bara på den här telefonen.</Text>
          <GreenButton label="Lägg till råvara" icon="add" onPress={onAdd} />
        </View>
      ) : <>
      <SectionTitle title="Snabblista" action="Lägg till" onAction={onAdd} />
      <View className="flex-row flex-wrap gap-2">
        {pantry.map((item) => (
          <View key={item.id} className="flex-row items-center gap-2 rounded-full border border-[#e9ebe5] bg-white px-3 py-2">
            <Text className="text-[13px]">{item.icon}</Text>
            <Text className="text-[11px] font-semibold text-ink">{item.name}</Text>
            <Text className="text-[10px] text-[#85918b]">{item.amount}{item.unit}</Text>
          </View>
        ))}
      </View>

      <SectionTitle title="I kylen" />
      <View className="overflow-hidden rounded-[20px] border border-[#e9ebe5] bg-white">
        {pantry.map((item, index) => (
          <View key={item.id} className={`flex-row items-center px-4 py-3 ${index !== pantry.length - 1 ? 'border-b border-[#eff0ec]' : ''}`}>
            <Text className="mr-3 text-[20px]">{item.icon}</Text>
            <View className="flex-1"><Text className="text-[13px] font-bold text-ink">{item.name}</Text><Text className="mt-0.5 text-[11px] text-[#89938e]">{item.amount} {item.unit}</Text></View>
            <Pressable accessibilityLabel={`Minska ${item.name}`} onPress={() => onAmountChange(pantry.map((entry) => entry.id === item.id ? { ...entry, amount: Math.max(0, entry.amount - amountStep(item)) } : entry))} className="h-8 w-8 items-center justify-center rounded-full bg-[#f3f5f1]"><Ionicons name="remove" size={17} color="#3b9579" /></Pressable>
            <Pressable accessibilityLabel={`Öka ${item.name}`} onPress={() => onAmountChange(pantry.map((entry) => entry.id === item.id ? { ...entry, amount: entry.amount + amountStep(item) } : entry))} className="ml-2 h-8 w-8 items-center justify-center rounded-full bg-mist"><Ionicons name="add" size={17} color="#3b9579" /></Pressable>
          </View>
        ))}
      </View>
      </>}
    </ScrollView>
  );
}

function RecipesScreen({
  query,
  setQuery,
  filter,
  setFilter,
  recipes,
  getAvailability,
  onRecipe,
}: {
  query: string;
  setQuery: (value: string) => void;
  filter: string;
  setFilter: (value: string) => void;
  recipes: Recipe[];
  getAvailability: (recipe: Recipe) => number;
  onRecipe: (recipe: Recipe) => void;
}) {
  return (
    <View className="flex-1 px-5">
      <Text className="mb-4 mt-3 text-[24px] font-black text-ink">Recept</Text>
      <View className="mb-3 h-12 flex-row items-center rounded-full border border-[#e9ebe5] bg-white px-4">
        <Ionicons name="search-outline" size={17} color="#9aa59f" />
        <TextInput value={query} onChangeText={setQuery} placeholder="Sök efter maträtter eller råvaror..." placeholderTextColor="#9aa59f" className="ml-2 flex-1 text-[13px] text-ink" returnKeyType="search" />
        {query ? <Pressable onPress={() => setQuery('')} accessibilityLabel="Rensa sökning"><Ionicons name="close-circle" size={18} color="#9aa59f" /></Pressable> : null}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-4 max-h-10">
        {['Alla', 'Kan laga nu', 'Under 30 min'].map((option) => (
          <Pressable key={option} onPress={() => setFilter(option)} className={`mr-2 rounded-full px-4 py-2 ${filter === option ? 'bg-leaf' : 'border border-[#e9ebe5] bg-white'}`}>
            <Text className={`text-[12px] font-bold ${filter === option ? 'text-white' : 'text-[#65736c]'}`}>{option}</Text>
          </Pressable>
        ))}
      </ScrollView>
      <ScrollView className="flex-1" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 20 }}>
        {recipes.map((recipe) => <RecipeCard key={recipe.id} recipe={recipe} available={getAvailability(recipe)} onPress={() => onRecipe(recipe)} compact />)}
        {recipes.length === 0 ? (
          <View className="items-center py-16"><Text className="text-[32px]">🥣</Text><Text className="mt-3 font-bold text-ink">Inga recept hittades</Text><Text className="mt-1 text-[13px] text-[#87938d]">Prova ett annat sökord eller filter.</Text></View>
        ) : null}
      </ScrollView>
    </View>
  );
}

function RecipeDetailScreen({
  recipe,
  pantry,
  portions,
  setPortions,
  favorite,
  onFavorite,
  onBack,
  onCook,
  onAdd,
}: {
  recipe: Recipe;
  pantry: PantryItem[];
  portions: number;
  setPortions: (value: number) => void;
  favorite: boolean;
  onFavorite: () => void;
  onBack: () => void;
  onCook: () => void;
  onAdd: () => void;
}) {
  const { height } = useWindowDimensions();
  return (
    <View className="flex-1">
      <ScrollView className="flex-1" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 110 }}>
        <View className="relative">
          <Image source={{ uri: recipe.image }} className="w-full" style={{ height: Math.min(280, Math.max(200, height * 0.33)) }} resizeMode="cover" />
          <View className="absolute left-5 right-5 top-3 flex-row justify-between">
            <IconButton name="arrow-back" label="Tillbaka" onPress={onBack} />
            <IconButton name={favorite ? 'heart' : 'heart-outline'} label={favorite ? 'Ta bort favorit' : 'Spara som favorit'} onPress={onFavorite} />
          </View>
        </View>
        <View className="px-5 pt-4">
          <Text className="text-[23px] font-black text-ink">{recipe.name}</Text>
          <Text className="mt-1 text-[13px] leading-5 text-[#77837c]">{recipe.description}</Text>
          <View className="mt-4 flex-row gap-2">
            <InfoPill icon="time-outline" label={`${recipe.minutes} min`} />
            <InfoPill icon="people-outline" label={`${portions} portioner`} />
            <InfoPill icon="flame-outline" label={`${recipe.kcal} kcal`} />
          </View>
          <SectionTitle title="MAKRONUTRIENTER" />
          <View className="flex-row gap-2">
            <NutrientPill text="Protein 38g" />
            <NutrientPill text="Kolhydrater 62g" />
            <NutrientPill text="Fett 22g" />
          </View>
          <View className="mt-4 flex-row items-center justify-between rounded-2xl border border-[#e9ebe5] bg-white px-4 py-3">
            <Text className="text-[13px] font-bold text-ink">Portioner</Text>
            <View className="flex-row items-center gap-4">
              <Pressable onPress={() => setPortions(Math.max(1, portions - 1))} className="h-8 w-8 items-center justify-center rounded-lg bg-mist"><Ionicons name="remove" size={17} color="#3b9579" /></Pressable>
              <Text className="min-w-[18px] text-center font-extrabold text-ink">{portions}</Text>
              <Pressable onPress={() => setPortions(Math.min(12, portions + 1))} className="h-8 w-8 items-center justify-center rounded-lg bg-mist"><Ionicons name="add" size={17} color="#3b9579" /></Pressable>
            </View>
          </View>
          <SectionTitle title="Ingredienser" action="Lägg till råvara" onAction={onAdd} />
          <View className="overflow-hidden rounded-[20px] border border-[#e9ebe5] bg-white">
            {recipe.ingredients.map((ingredient, index) => {
              const item = pantry.find((entry) => entry.name.toLocaleLowerCase('sv-SE') === ingredient.name.toLocaleLowerCase('sv-SE') && entry.unit === ingredient.unit);
              const amount = ingredient.amount * portions / 2;
              return (
                <View key={`${ingredient.name}-${index}`} className="flex-row items-center border-b border-[#eff0ec] px-4 py-3 last:border-0">
                  <View className={`mr-3 h-6 w-6 items-center justify-center rounded-full ${item && item.amount >= amount ? 'bg-mist' : 'bg-[#fff0ec]'}`}>
                    <Ionicons name={item && item.amount >= amount ? 'checkmark' : 'add'} size={14} color={item && item.amount >= amount ? '#3b9579' : '#df6655'} />
                  </View>
                  <Text className="flex-1 text-[13px] text-ink">{amount} {ingredient.unit} {ingredient.name}</Text>
                  <Text className={`text-[11px] font-semibold ${item && item.amount >= amount ? 'text-leaf' : 'text-[#df6655]'}`}>{item && item.amount >= amount ? 'I kylen' : 'Saknas'}</Text>
                </View>
              );
            })}
          </View>
          <SectionTitle title="Gör så här" />
          {recipe.steps.map((instruction, index) => (
            <View key={instruction} className="mb-3 flex-row gap-3 rounded-2xl bg-white p-4">
              <View className="h-7 w-7 items-center justify-center rounded-full bg-mist"><Text className="text-[12px] font-black text-leaf">{index + 1}</Text></View>
              <Text className="flex-1 text-[13px] leading-5 text-ink">{instruction}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
      <View className="absolute bottom-0 left-0 right-0 border-t border-[#e9ebe5] bg-paper px-5 pb-3 pt-3">
        <GreenButton label="Börja laga" icon="arrow-forward" onPress={onCook} />
      </View>
    </View>
  );
}

function InfoPill({ icon, label }: { icon: keyof typeof Ionicons.glyphMap; label: string }) {
  return <View className="flex-row items-center gap-1 rounded-full bg-mist px-3 py-2"><Ionicons name={icon} size={14} color="#3b9579" /><Text className="text-[11px] font-semibold text-ink">{label}</Text></View>;
}

function NutrientPill({ text }: { text: string }) {
  return <View className="rounded-full bg-mist px-3 py-2"><Text className="text-[10px] font-semibold text-leaf">{text}</Text></View>;
}

function CookingScreen({ recipe, step, setStep, onBack, onComplete }: { recipe: Recipe; step: number; setStep: (value: number) => void; onBack: () => void; onComplete: () => void }) {
  const progress = (step + 1) / recipe.steps.length;
  return (
    <View className="flex-1 px-5 pb-4">
      <View className="mb-5 mt-3 flex-row items-center justify-between">
        <View className="rounded-full bg-mist px-3 py-2"><Text className="text-[11px] font-bold text-leaf">♧  {recipe.minutes} min kvar</Text></View>
        <IconButton name="close" label="Avsluta matlagning" onPress={onBack} />
      </View>
      <View className="mb-5 flex-row items-center justify-between">
        <Text className="text-[12px] font-semibold text-[#68776f]">Steg {step + 1} av {recipe.steps.length}</Text>
        <Text className="text-[12px] font-bold text-leaf">{Math.round(progress * 100)}% klart</Text>
      </View>
      <View className="mb-6 h-1.5 overflow-hidden rounded-full bg-[#e5e9e3]"><View className="h-full rounded-full bg-leaf" style={{ width: `${progress * 100}%` }} /></View>
      <View className="items-center rounded-[24px] border border-[#eceee8] bg-white px-6 py-7">
        <View className="mb-5 h-16 w-16 items-center justify-center rounded-full border-[2px] border-leaf bg-mist"><Text className="text-[26px] font-black text-leaf">{step + 1}</Text></View>
        <Text className="text-center text-[17px] font-bold leading-6 text-ink">{recipe.steps[step]}</Text>
        <View className="mt-5 flex-row items-center gap-2"><Ionicons name="sparkles-outline" size={15} color="#3b9579" /><Text className="text-[12px] text-[#87938d]">Ta det i din egen takt</Text></View>
      </View>
      <View className="mt-auto flex-row gap-3">
        <Pressable disabled={step === 0} onPress={() => setStep(step - 1)} className={`min-h-[50px] flex-1 items-center justify-center rounded-2xl bg-white ${step === 0 ? 'opacity-40' : ''}`}><Text className="font-bold text-ink">←  Tillbaka</Text></Pressable>
        {step < recipe.steps.length - 1
          ? <View className="flex-1"><GreenButton label="Nästa" icon="arrow-forward" onPress={() => setStep(step + 1)} /></View>
          : <View className="flex-1"><GreenButton label="Maten är klar" icon="checkmark" onPress={onComplete} /></View>}
      </View>
    </View>
  );
}

function AddIngredientScreen({ name, setName, amount, setAmount, unit, setUnit, error, onBack, onAdd }: { name: string; setName: (value: string) => void; amount: string; setAmount: (value: string) => void; unit: string; setUnit: (value: string) => void; error: string | null; onBack: () => void; onAdd: () => void }) {
  const suggestions = name.trim()
    ? [...new Set(RECIPES.flatMap((recipe) => recipe.ingredients.map((ingredient) => ingredient.name)))].filter((ingredient) => ingredient.toLocaleLowerCase('sv-SE').includes(name.trim().toLocaleLowerCase('sv-SE')) && ingredient.toLocaleLowerCase('sv-SE') !== name.trim().toLocaleLowerCase('sv-SE')).slice(0, 5)
    : [];
  return (
    <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <ScrollView className="flex-1 px-5" keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 28 }}>
      <View className="mb-5 mt-3 flex-row items-center justify-between">
        <Text className="text-[22px] font-black text-ink">Lägg till råvara</Text>
        <IconButton name="close" label="Stäng" onPress={onBack} />
      </View>
      <View className="mb-4 h-12 flex-row items-center rounded-full border border-[#e9ebe5] bg-white px-4">
        <Ionicons name="search-outline" size={17} color="#9aa59f" />
        <TextInput value={name} onChangeText={setName} placeholder="Sök eller skriv råvara..." placeholderTextColor="#9aa59f" className="ml-2 flex-1 text-[13px] text-ink" autoCapitalize="words" maxLength={40} returnKeyType="next" />
      </View>
      {suggestions.length > 0 ? (
        <View className="mb-4 overflow-hidden rounded-2xl border border-[#e9ebe5] bg-white">
          {suggestions.map((suggestion) => <Pressable key={suggestion} onPress={() => setName(suggestion)} className="border-b border-[#eff0ec] px-4 py-3"><Text className="text-[13px] font-semibold text-ink">{suggestion}</Text></Pressable>)}
        </View>
      ) : null}
      {error ? <Text accessibilityRole="alert" className="mb-3 text-[12px] font-semibold text-[#df6655]">{error}</Text> : null}
      <View className="mb-4 flex-row items-center rounded-[20px] border border-leaf bg-white p-4">
        <View className="mr-3 h-11 w-11 items-center justify-center rounded-2xl bg-mist"><Text className="text-[21px]">🥬</Text></View>
        <View className="flex-1"><Text className="font-extrabold text-ink">{name || 'Ny råvara'}</Text><Text className="mt-1 text-[11px] text-[#87938d]">Lägg till i ditt kylskåp</Text></View>
        <Ionicons name="checkmark-circle" size={21} color="#3b9579" />
      </View>
      <View className="rounded-[20px] border border-[#e9ebe5] bg-white p-4">
        <Text className="mb-3 text-[14px] font-extrabold text-ink">Mängd</Text>
        <TextInput value={amount} onChangeText={setAmount} keyboardType="decimal-pad" className="border-b border-[#eff0ec] pb-3 text-[18px] font-bold text-ink" />
        <Text className="mb-3 mt-4 text-[12px] text-[#77837c]">Välj enhet</Text>
        <View className="flex-row flex-wrap gap-2">
          {[{ label: 'gram', value: 'g' }, { label: 'kg', value: 'kg' }, { label: 'ml', value: 'ml' }, { label: 'liter', value: 'l' }, { label: 'st', value: 'st' }].map((option) => <Pressable key={option.value} onPress={() => setUnit(option.value)} className={`rounded-full px-3 py-2 ${unit === option.value ? 'bg-leaf' : 'bg-paper'}`}><Text className={`text-[11px] font-semibold ${unit === option.value ? 'text-white' : 'text-[#607068]'}`}>{option.label}</Text></Pressable>)}
        </View>
        <Text className="mt-4 border-t border-[#eff0ec] pt-3 text-[11px] text-leaf">Sparas som {unit === 'kg' ? 'gram' : unit === 'l' ? 'milliliter' : unit}</Text>
      </View>
      <View className="mt-4"><GreenButton label="Lägg till i kylskåpet" icon="add" onPress={onAdd} /></View>
    </ScrollView>
    </KeyboardAvoidingView>
  );
}

function HistoryScreen({ history, onRecipe }: { history: CookedMeal[]; onRecipe: (recipe: Recipe) => void }) {
  const today = new Date().toLocaleDateString('sv-SE');
  const weekStart = new Date();
  weekStart.setHours(0, 0, 0, 0);
  weekStart.setDate(weekStart.getDate() - (weekStart.getDay() + 6) % 7);
  const mealsThisWeek = history.filter((meal) => new Date(meal.cookedAt) >= weekStart).length;
  return (
    <ScrollView className="flex-1 px-5" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
      <Text className="mb-4 mt-3 text-[24px] font-black text-ink">Historik</Text>
      <View className="mb-4 flex-row items-center gap-2 rounded-2xl bg-mist px-4 py-3"><Ionicons name="time-outline" size={17} color="#3b9579" /><Text className="text-[12px] font-semibold text-leaf">Den här veckan: {mealsThisWeek} måltider lagade</Text></View>
      {history.length === 0 ? (
        <View className="items-center rounded-[22px] bg-white px-6 py-10"><Text className="text-[32px]">🍽️</Text><Text className="mt-3 font-bold text-ink">Ditt köksäventyr börjar här</Text><Text className="mt-1 text-center text-[13px] text-[#87938d]">När du lagar ett recept visas det här.</Text></View>
      ) : history.map((meal) => {
        const recipe = RECIPES.find((item) => item.id === meal.recipeId);
        if (!recipe) return null;
        const date = new Date(meal.cookedAt);
        const label = date.toLocaleDateString('sv-SE') === today ? 'Idag' : date.toLocaleDateString('sv-SE', { day: 'numeric', month: 'short' });
        return (
          <View key={meal.id}>
            <Text className="mb-2 mt-3 text-[13px] font-extrabold text-ink">{label}</Text>
            <Pressable onPress={() => onRecipe(recipe)} className="mb-2 flex-row items-center rounded-[20px] border border-[#e9ebe5] bg-white p-2">
              <Image source={{ uri: recipe.image }} className="h-[66px] w-[66px] rounded-2xl" resizeMode="cover" />
              <View className="flex-1 px-3"><Text className="font-extrabold text-ink">{recipe.name}</Text><Text className="mt-1 text-[11px] text-[#77837c]">{recipe.kcal} kcal · {meal.portions} portioner</Text></View>
              <Text className="mr-2 rounded-lg bg-paper px-2 py-1 text-[10px] text-[#77837c]">{date.toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' })}</Text>
            </Pressable>
          </View>
        );
      })}
    </ScrollView>
  );
}

function ProfileScreen({ pantryCount, favorites, onClearHistory, onClearPantry }: { pantryCount: number; favorites: number; onClearHistory: () => void; onClearPantry: () => void }) {
  return (
    <ScrollView className="flex-1 px-5" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 25 }}>
      <View className="items-center pb-5 pt-6">
        <View className="mb-3 h-[76px] w-[76px] items-center justify-center rounded-full bg-mist"><Ionicons name="home-outline" size={32} color="#3b9579" /></View>
        <Text className="text-[20px] font-black text-ink">Mitt kök</Text>
        <Text className="mt-1 text-center text-[12px] text-[#87938d]">Ingen inloggning. Ditt kylskåp och din historik sparas lokalt.</Text>
      </View>
      <ProfileGroup title="DINA DATA">
        <ProfileRow title="Råvaror i kylen" subtitle={`${pantryCount} sparade på den här telefonen`} />
        <ProfileRow title="Favoritrecept" subtitle={`${favorites} sparade`} />
        <ProfileRow title="Töm kylskåpet" danger onPress={onClearPantry} />
        <ProfileRow title="Rensa historik" danger onPress={onClearHistory} />
      </ProfileGroup>
      <ProfileGroup title="PREFERENSER">
        <ProfileRow title="Enheter" subtitle="Metriska" />
        <ProfileRow title="Språk" subtitle="Svenska" />
      </ProfileGroup>
      <ProfileGroup title="OM">
        <ProfileRow title="Version 1.0.0" />
        <ProfileRow title="Lokal lagring" subtitle="Receptbilder hämtas via internet" />
      </ProfileGroup>
    </ScrollView>
  );
}

function ProfileGroup({ title, children }: { title: string; children: ReactNode }) {
  return <View className="mb-5"><Text className="mb-2 ml-1 text-[11px] font-extrabold text-[#74817a]">{title}</Text><View className="overflow-hidden rounded-[18px] border border-[#e9ebe5] bg-white">{children}</View></View>;
}

function ProfileRow({ title, subtitle, danger = false, onPress }: { title: string; subtitle?: string; danger?: boolean; onPress?: () => void }) {
  return <Pressable onPress={onPress} accessibilityRole={onPress ? 'button' : undefined} className="min-h-[52px] flex-row items-center border-b border-[#eff0ec] px-4"><View className="flex-1"><Text className={`text-[13px] font-medium ${danger ? 'text-[#df6655]' : 'text-ink'}`}>{title}</Text>{subtitle ? <Text className="mt-0.5 text-[10px] text-[#87938d]">{subtitle}</Text> : null}</View>{onPress ? <Ionicons name="chevron-forward" size={15} color="#9ba69f" /> : null}</Pressable>;
}

function CompletionScreen({ recipe, onHistory, onHome }: { recipe: Recipe; onHistory: () => void; onHome: () => void }) {
  return (
    <View className="flex-1 px-5">
      <View className="flex-1 items-center justify-center">
        <View className="mb-5 h-[76px] w-[76px] items-center justify-center rounded-full bg-mist"><Ionicons name="trophy-outline" size={35} color="#3b9579" /></View>
        <Text className="text-center text-[24px] font-black text-ink">Maten är klar! 🎉</Text>
        <Text className="mt-2 text-center text-[13px] text-[#77837c]">Hoppas det smakade bra.</Text>
        <View className="mt-8 w-full rounded-[22px] border border-[#e9ebe5] bg-white p-4">
          <Text className="mb-3 text-[14px] font-extrabold text-ink">Din kyl har uppdaterats</Text>
          {recipe.ingredients.slice(0, 4).map((ingredient) => (
            <View key={ingredient.name} className="flex-row items-center border-t border-[#eff0ec] py-3"><Text className="flex-1 text-[12px] text-ink">{ingredient.name}</Text><Text className="text-[11px] text-[#9aa59f]">Använd mängd</Text><Ionicons name="checkmark" size={15} color="#3b9579" /></View>
          ))}
        </View>
      </View>
      <View className="mb-4 gap-3"><GreenButton label="Visa min historik" icon="arrow-forward" onPress={onHistory} /><Pressable onPress={onHome} className="items-center py-2"><Text className="font-semibold text-[#68776f]">Till startsidan</Text></Pressable></View>
    </View>
  );
}

function BottomNav({ active, onSelect }: { active: Tab; onSelect: (tab: Tab) => void }) {
  return (
    <View className="min-h-[66px] flex-row border-t border-[#eaede7] bg-white px-2 pt-2">
      {TABS.map((item) => {
        const selected = active === item.label;
        return (
          <Pressable key={item.label} accessibilityRole="tab" accessibilityState={{ selected }} onPress={() => onSelect(item.label)} className="flex-1 items-center gap-1">
            <View className={`h-8 w-9 items-center justify-center rounded-full ${selected ? 'bg-mist' : ''}`}><Ionicons name={selected ? item.icon.replace('-outline', '') as keyof typeof Ionicons.glyphMap : item.icon} size={19} color={selected ? '#3b9579' : '#87948d'} /></View>
            <Text className={`text-[10px] ${selected ? 'font-bold text-leaf' : 'text-[#68776f]'}`}>{item.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}