import { Ionicons } from '@expo/vector-icons';
import { useId, useState, type ReactNode, type ComponentProps } from 'react';
import { ActivityIndicator, Image, Platform, Pressable, ScrollView, StatusBar, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { Colors, NoWebOutline } from '@/constants/theme';

// Authentication is intentionally dark, matching the approved brand mockup.
// All colours are taken from the same shared palette as the member screens.
const c = Colors.dark;
const hero = require('../../assets/images/branch-clock-gym.jpg');
type Icon = ComponentProps<typeof Ionicons>['name'];
export function AuthScreen({ heading, highlight, subtitle, onBack, children }: {
  heading: string; highlight: string; subtitle: string; onBack?: () => void;
  children: ReactNode;
}) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  return <SafeAreaView style={styles.screen} edges={['top','bottom','left','right']}>
    <StatusBar barStyle="light-content" />
    <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}
      automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'} keyboardShouldPersistTaps="handled"
      keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
      showsVerticalScrollIndicator={false}>
      <View style={styles.hero}>
        <Image source={hero} style={styles.heroImage} resizeMode="cover" accessible={false}/>
        <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" pointerEvents="none">
          <Defs><LinearGradient id={`${id}hero`} x1="0%" y1="0%" x2="100%" y2="0%"><Stop offset="0%" stopColor={c.sportBackground} stopOpacity={1}/><Stop offset="100%" stopColor={c.sportBackground} stopOpacity={0.12}/></LinearGradient><LinearGradient id={`${id}fade`} x1="0%" y1="0%" x2="0%" y2="100%"><Stop offset="0%" stopColor={c.sportBackground} stopOpacity={0}/><Stop offset="100%" stopColor={c.sportBackground} stopOpacity={1}/></LinearGradient></Defs>
          <Rect width="100%" height="100%" fill={`url(#${id}hero)`}/><Rect width="100%" height="100%" fill={`url(#${id}fade)`}/>
        </Svg>
        {onBack && <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={onBack} style={styles.back}><Ionicons name="chevron-back" size={22} color={c.sportText}/></Pressable>}
        <View style={styles.logo} accessibilityLabel="Gym Connect">
          <View style={styles.stripes}><View style={[styles.stripe,{backgroundColor:c.sportLime}]}/><View style={[styles.stripe,{backgroundColor:c.sportRed}]}/></View>
          <Text style={styles.brand}>Gym{'\n'}Connect</Text>
        </View>
      </View>
      <View style={styles.body}>
        <View style={styles.taglineRow}><View style={styles.dash}/><Text style={styles.tagline}>TRAIN · TRACK · PROGRESS</Text></View>
        <Text accessibilityRole="header" style={styles.heading}>{heading}{'\n'}<Text style={styles.highlight}>{highlight}</Text></Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
        <View style={styles.form}>{children}</View>
      </View>
      <Svg width="100%" height={90} viewBox="0 0 400 90" preserveAspectRatio="none" pointerEvents="none">
        <Defs><LinearGradient id={`${id}lime`} x1="0%" x2="100%" y1="0%" y2="0%"><Stop offset="0%" stopColor={c.sportLime} stopOpacity={0}/><Stop offset="100%" stopColor={c.sportLime} stopOpacity={0.6}/></LinearGradient><LinearGradient id={`${id}red`} x1="0%" x2="100%" y1="0%" y2="0%"><Stop offset="0%" stopColor={c.sportRed} stopOpacity={0}/><Stop offset="100%" stopColor={c.sportRed} stopOpacity={0.85}/></LinearGradient></Defs>
        <Path d="M0 86 C185 93 243 15 400 5 L400 25 C248 32 200 97 0 90 Z" fill={`url(#${id}lime)`}/><Path d="M0 90 C190 99 285 41 400 38 L400 53 C283 55 205 99 0 90 Z" fill={`url(#${id}red)`}/>
      </Svg>
    </ScrollView>
  </SafeAreaView>;
}
export function AuthField({ icon, label, password = false, onFocus, onBlur, ...props }: TextInputProps & {
  icon: Icon; label: string; password?: boolean;
}) {
  const [visible, setVisible] = useState(false);
  const [active, setActive] = useState(false);
  return <View style={[styles.field, active && {borderColor:c.sportLime}]}>
    <Ionicons name={icon} size={23} color={c.sportText}/>
    <TextInput {...props} style={[styles.input, NoWebOutline]} accessibilityLabel={label} placeholder={label}
      placeholderTextColor={c.sportTextSecondary} secureTextEntry={password && !visible}
      onFocus={event => { setActive(true); onFocus?.(event); }}
      onBlur={event => { setActive(false); onBlur?.(event); }}
      selectionColor={c.sportTeal}/>
    {password && <Pressable accessibilityRole="button" accessibilityLabel={visible?'Hide password':'Show password'} hitSlop={8} onPress={()=>setVisible(v=>!v)}>
      <Ionicons name={visible?'eye-outline':'eye-off-outline'} size={22} color={c.sportText}/>
    </Pressable>}
  </View>;
}
export function AuthButton({ title, onPress, busy = false, secondary = false }: {title:string; onPress:()=>void; busy?:boolean; secondary?:boolean}) {
  return <Pressable accessibilityRole="button" accessibilityState={{disabled:busy,busy}} disabled={busy} onPress={onPress}
    style={({pressed})=>[styles.button, secondary && styles.secondary, (pressed || busy) && {opacity:0.7}]}>
    {busy ? <ActivityIndicator color={secondary?c.sportLime:c.sportOnLime}/> : <Text style={[styles.buttonText,secondary && styles.secondaryText]}>{title}</Text>}
  </Pressable>;
}
export function AuthDivider({ text }: {text:string}) {return <View style={styles.dividerRow}><View style={styles.divider}/><Text style={styles.dividerText}>{text}</Text><View style={styles.divider}/></View>;}
export function AuthMessage({ error, notice }: {error?:string;notice?:string}) {return error || notice ? <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={[styles.message,{color:error?c.sportBranchClosed:c.sportTeal}]}>{error || notice}</Text>:null;}
export function AuthOptions({remember,onRemember,onReset,busy}: {remember:boolean;onRemember:()=>void;onReset:()=>void;busy:boolean}) {return <View style={styles.options}>
  <Pressable disabled={busy} accessibilityRole="checkbox" accessibilityState={{checked:remember,disabled:busy}} onPress={onRemember} style={styles.remember}>
    <Ionicons name={remember?'checkbox':'square-outline'} size={24} color={remember?c.sportLime:c.sportText}/><Text style={styles.optionText}>Remember me</Text>
  </Pressable>
  <Pressable disabled={busy} accessibilityRole="button" onPress={onReset} hitSlop={8}><Text style={[styles.optionText,{color:c.sportLime}]}>Forgot password?</Text></Pressable>
</View>;}
const styles=StyleSheet.create({
  screen:{flex:1,backgroundColor:c.sportBackground},scroll:{flex:1},scrollContent:{flexGrow:1,paddingBottom:12,width:'100%',maxWidth:500,alignSelf:'center'},
  hero:{height:190,overflow:'hidden',justifyContent:'center',paddingHorizontal:24},heroImage:{...StyleSheet.absoluteFill,width:'100%',height:'100%'},
  back:{position:'absolute',top:6,left:24,width:44,height:44,borderRadius:22,borderWidth:1,borderColor:c.sportBranchHeroBorder,backgroundColor:c.sportBackground,alignItems:'center',justifyContent:'center'},
  logo:{flexDirection:'row',alignItems:'center',gap:12,marginTop:28},stripes:{flexDirection:'row',gap:6,paddingHorizontal:9},stripe:{width:19,height:42,borderRadius:5,transform:[{skewX:'-32deg'}]},brand:{fontSize:29,lineHeight:27,fontWeight:'900',fontStyle:'italic',color:c.sportText,letterSpacing:-1},
  body:{paddingHorizontal:24,paddingTop:10,paddingBottom:24},taglineRow:{flexDirection:'row',alignItems:'center',gap:10,marginBottom:15},dash:{width:28,height:3,borderRadius:2,backgroundColor:c.sportLime},tagline:{fontSize:12,fontWeight:'800',letterSpacing:1.8,color:c.sportTeal,flexShrink:1},heading:{fontSize:48,lineHeight:49,fontWeight:'900',letterSpacing:-1.8,color:c.sportText},highlight:{color:c.sportLime},subtitle:{fontSize:16,lineHeight:24,color:c.sportTextSecondary,marginTop:16,marginBottom:27},
  form:{gap:14},field:{flexDirection:'row',alignItems:'center',gap:12,paddingHorizontal:16,borderRadius:19,borderWidth:1,borderColor:c.sportBranchHeroBorder,minHeight:56,backgroundColor:c.sportSurface},input:{flex:1,minWidth:0,color:c.sportText,fontSize:16,paddingVertical:14},
  options:{flexDirection:'row',flexWrap:'wrap',alignItems:'center',justifyContent:'space-between',gap:12,marginVertical:7},remember:{flexDirection:'row',alignItems:'center',gap:8},optionText:{fontSize:14,color:c.sportText},button:{minHeight:55,borderRadius:28,justifyContent:'center',alignItems:'center',backgroundColor:c.sportLime},buttonText:{color:c.sportOnLime,fontWeight:'800',fontSize:19},secondary:{backgroundColor:c.sportBackground,borderWidth:1.5,borderColor:c.sportLime},secondaryText:{color:c.sportLime},dividerRow:{flexDirection:'row',alignItems:'center',gap:12,marginVertical:16},divider:{height:1,flex:1,backgroundColor:c.sportBranchHeroBorder},dividerText:{fontSize:13,color:c.sportTextSecondary},message:{fontSize:14,lineHeight:21},
});
