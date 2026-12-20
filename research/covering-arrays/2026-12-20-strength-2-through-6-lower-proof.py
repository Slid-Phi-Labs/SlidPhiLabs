"""Slid Phi Labs / Corey Ptaszenski - 2026-12-20 - CuNI 1.2
Strength 2 through 6 covering-array lower bounds: exact replay.
This is an extension and numerical evaluation of the permutation-separation
argument submitted earlier on 2026-12-20 in
research/covering-arrays/2026-12-20-permutation-lower-proof.py.
No assertion of theorem novelty or publication priority. AI assisted.

The exact current reference is chrispbsmolen/ca-tools:
table/lower_bounds.csv blob 19cab4b7df23cb1a59fd336169e3e8981a8dabdf
table/ca_frame.csv blob 7f4b9e5fbf66fa2f1995b38557821394a0738922
The included compact projection preserves only the numeric parameters and
lower/upper fields (t=2..6, v=3..9). All stronger values are defined relative
to this snapshot. Previously submitted parameter points are excluded.
Do not interpret the row count as a count of independent new theorems.

Proof: For CA(N;2,k,v), each symbol class has size >=v. In a row
permutation, event E_c means that some complete class A precedes another
complete class B in column c. Events of distinct columns are disjoint:
if C precedes D in a second column, x in A intersect D and y in B intersect C
exist; x precedes y and y precedes x, contradiction.
For profile (s_1,...,s_v), a permutation outside E has a last-starting
class j, with all other classes started but incomplete when j first appears.
Choose b_i rows from each other class, 1<=b_i<s_i, where t=sum b_i.
The exact complement count for a fixed j and b is
s_j * product_i C(s_i,b_i) * t! * (N-t-1)!.
Sum these disjoint possibilities. Minimize E numerator over all sorted
profiles with s_i>=v and sum s_i=N. Then k * e(N,v)<=N!.
If k*e>N!, N is impossible; row duplication also excludes all smaller N.

Higher strengths: Fix any t-2 columns and any assignment of their symbols.
The corresponding slice of rows is a strength-two covering array on the
other k-t+2 columns. The slices partition the full array; each has at least
L_2(k-t+2,v) rows. Hence CAN(t,k,v)>=v^(t-2)*L_2(k-t+2,v).
This slicing argument is standard. The numerical consequences are evaluated
with exact integers, not numerical infeasibility or unsuccessful searches.

Run python3 proof.py. Standard library only. The companion C++ implementation
in the research evidence counts by earliest class completion instead of
last start, independently matching all 240 exact numerator/denominator
and minimizing-profile certificates (165,294 integer partitions).
"""
from fractions import Fraction
from functools import lru_cache
from itertools import groupby
from math import factorial,comb
import json,csv,collections
from pathlib import Path
P=Path(__file__).resolve().parent
def parts(total,q,low):
 if q==0:
  if total==0:yield ()
  return
 if q==1:
  if total>=low:yield (total,)
  return
 for x in range(low,total//q+1):
  for rest in parts(total-x,q-1,x):yield (x,)+rest
def exact_min(N,v):
 fact=[factorial(i) for i in range(N+1)];den=fact[N];shift=N+1;mask=(1<<shift)-1
 # Kronecker substitution; coefficients <=2^N < base, so no carries.
 @lru_cache(None)
 def middle(s):return sum(comb(s,j)<<(shift*j) for j in range(1,s))
 @lru_cache(None)
 def prod(stats):
  if not stats:return 1
  return middle(stats[0])*prod(stats[1:])
 @lru_cache(None)
 def middle_sum(stats):
  q=prod(stats);score=0;i=0
  while q:
   c=q&mask
   if c:score+=c*fact[i]*fact[N-i-1]
   q>>=shift;i+=1
  return score
 best=-1;arg=None;count=0
 for sizes in parts(N,v,v):
  count+=1;good=0
  for s,items in groupby(sizes):
   mult=len(list(items));i=sizes.index(s)
   good+=mult*s*middle_sum(sizes[:i]+sizes[i+1:])
  if good>best:best=good;arg=sizes
 if count==0:raise ValueError("N below v^2")
 return den-best,den,arg,count

import zlib,base64
DATA = (
    'c-n2f*{=1vlBM@9`+8llZ~Q8Sy0FU$*l<&Yw1F~EIPY$LgOV7*nVJ8Ydud1_DfWyQ5%E9%`CtC+|Nbxk+yC`H|NH;(|NQem{f~b#'
    'KmYz;|NFZ5PyZ?X<-hVb|K@-G)8F+k#`W*H>VGk<f6vwYi+TNfu44F$W&L|D)4E(Q*Y|Rz(#++0x1Y<pQXS@Ur8duHds2I|ZAz_v'
    '`S!n*%yk}rY5k{v1(|=TnCq2Rs^*&XR?)_DUGlo_=DMu+$GL9nLs#)rc#G5PUtZ8#M=`Ch$<Y9%^uL@AkXl~A`tMtHsfY5H%K>t('
    'E77{j{T5=bx}{(*Q2WYrCG!C-jP=AgKn!WDlvYXGhm1D<N-#(ov;UP<*snHXUiDehMzVUts*UfeQSh9ft4{j)y*GI8yIKV<b^UuU'
    '+h2|5a{N_uceP2K<}%Xg=Q91ZW-i-bvk&*b9?a$V>-OFG*Uh`D*1CCjHOnxiT5T|rx$J+#B(=VElykW%a+s9Yw~t{iSI;n|Dr-=g'
    'j7s~PCgs&Zrm2lG{%Dr(at%jQ=DNm0FljM(f+_W?$QVrGjpt3d+ZsH<<kt2WI@gt+Vy@TV2qyow21hiXw)#|zraY@{Vl?GhjT56O'
    'PiI0g<yoy2qbW~k&M_6+NzasT@VqJCYLggE`Nn!bneq*0EtCIP=_Ql@WJ)vnulXP*lmA@bmrVXt-WoUtU^+_E0_%w!EU?OuZTDwJ'
    'S)H%O4`4RU23YUM)gKSAx=>tmf&o@RSD!S%%4PLR1FT%u=so~-Uu+s9D4hfF^(&nZNX-8=TY$lAik>oayM1C6JGNEy@&c<+adnde'
    '&}UaaIRNEYg);zCb~`{`T|D+~f%S3SB$_iHXcEmO=>reYna8sMX!~JbS;H_+^Gab^o6!PPQnJ7*=`@KJYJH`107mRIMK672yM}ZN'
    '-;iFD^7`Kan59EDz?xgA`2)-~F|T3q0WAOw185O4xwO@TSp5!A0g?e$6Qq<az!T*FeKkW`-P-^>Val=QCXiK-{B`Bk+;obA)HP(%'
    'nqCjmR;|-dJ|wO6Yaz__U(cH$(;%HsT3zi!a@6u23{nS6So`bgo48r>*F<lTwUn&}I0$9Vs|60SR@jBubov<Th6fp|EIHbg$I5FJ'
    '>L8WY&#R6O(pTwnGP&2ma=+^6Lt0tio>yD-@lCsHqR*^$2U$~nW`!HyRJ%r9F6NmL)>r0go*7YyNqHpJ_|-QKGW1Nh2zgbL@+{O('
    '3l3Q&Y$oN|)^N<tq&)j-;k=fd4_U<_v$g67D%ymuMS8^Ns%g2I^SRu!`+DoS-m`U#@8eUm=DF5<#uWd)z?POZOuHfhS>t!T_5zIX'
    'VS%QRWq_{kY=G5Mt9ylwSTq3J(Cz@XVfK~P+G#jo?^X@4vYj^DG}LJgFx4Lqz_u~jSJ=U2o9G&ZdDw!j1tZU3fwej&o9J3Fiu?T4'
    '!Ah}du=m>w*bA&3LbD~U3>KTq>VRw8Yk{>$yRTi%Sc5Ic>Y+8bT-N#!+$*e?Hqpj<Y0J@AFYPO=b;%ZtwJy0=)>@Zr6|VkVlkFd?'
    'H`nZ5StZT3kFh+uD%A35v+XQPHVv(p_La`EWIIf!(rg8->AY5##wuyGMQ6=zF56X7*Kt{MUCXiNcAExkuItIGJ5|@E*5u2yYyjHI'
    '*2lVAhyA#9x4O}=Hs95C%k?;`q5)P(-FRWCcRgsb8rn2ghik!>bSAB=2B6Q_l1`RKTd*~EG}p&g8Jg>3s|+o=G}fZ#Ivta8^HWUV'
    'P}CekU-ZwcoLnDaXWxpO%vM>O>m}^w*ZSg+_0_JQuw!r4rL!i%R$ZCdY`C5g*F4ZTKh*rqX)7I02nSg+Qlq60(m9oBm-!)M^^j<g'
    'lIZ}$A}fuxny}-0k;%bn8brf3=(PXM{-MU_XUtQL^Z79tWz>(s=KFIn&MJ|ruvmJ3EH<AXgXwJ4U0Jl>){nuc3;h_Z%;(2ooSpPz'
    'uo<5pi}mN{V0#@2E?>4J>*vDy^J6d#_Tlo#w1j>RR?_=pvGqvt-&S<8DK3vv-ye(3=f_|=^Y}U~<NdMNe0~hZbi!WMU^U0*$6)3C'
    'vDkcm493}6KL(?Ds&6ArQq{FbQnzJpN}<14qkL^xENjN=jlF;Smgi1V#bT9R);h>s7?&j*tj)pZot;K5-%1q0@`Z7(;{b6mPJu~f'
    'w%FPlsmvcXI8d#R$sS|dj->5iI&5?VV+JFSUTk{ntF*y)SXndA!tA?ytC_}E=&J2yq5?{OuGhg}O%7{tJl9jZqnzLSh(gwSV1Pu0'
    'vlV^;mix--^99)av(c(Auy(lXuxfzz$5FxnYjQ*Aae%Qt(>}4jY<Bwu{Uv3GXtoX(VI5dyGl)j1EsF#Z(>{|mTx`mm_}K#(1mW+r'
    'ADPvEr$st~1NRIwdbOX$`o`JtAZ&^{0;_`{8c4Rx48>k;nb~~yZu4SQ>^@~J4DKz)jcckR5rTV0L)RiY?+5!9%gc=R+u4@QY;%{?'
    'd-Y?3aPFw~yI6r|b4WwB;E;}R!KI8qV%i$32(VpSGz1RGzQq(0vTf6qaSFwLmqhc`mYLBQntN*vISJGb()KK4kPc#d6thHZF69Yg'
    '%iIyWyKiSC$6?!|BX}R~ElCn=ZAi%Bdej;cDY<rEoqGW;FZ2%Cr96<0*gEV?U)lEOwKraKjr}f7g|3wc6JfQrfe0ga_ZAb`uz9Wh'
    '@Iq`o4<_j8-a>#99D;Vl^?3<mqC-{*i|ZTA*R0V7(VS_&l=+)8pFz-QxcWg5Q`|V6=ro#pMq(iQU6V3*+g@y!Q*qV7emVJB3NiWG'
    'A-S11Fmq1-VgYiq@2a2$O$VViaup{{R13{PEOs$ENRj|odQ?iyO<;&P7Ua@m(QVm3#We5gn2maBZYUvLPp$eFDSdT?V7X-bZXxtQ'
    ')1{SIS)(f#nky||b$-yQiNT59Km({d2+bN}{6NS(N2?BsK<-8KQ=_}&S+hs?Pf;%Vgn=rMe~}NG{;7e0&OuCa8M)Egy`3I_0B*IN'
    '#Rj@Q1Of(|D4IC(9*o04&YbZrhA3vb^f(Nx{fEn!!$5AurN?1lCFh?jDCeq6kHbJ7#baxH=h6MU2t)^h?}Kp|SjBT?W@DJ=@Xw)A'
    'qd_dj;E@pgU~K$L@^w%oN-8crHu)u2{~YSV+<kgXkjUpPMq{JGb=Z2hH1}?mc4oSF+0d7krpMO1t@wB8oNNE<Ftm(4`{!76y024h'
    'h(>bHwKWpUXxU@y-Qnw5<9BwCF@Wco9-D0KeI9&j=>ECMbH0t(r&d<oCiV5kXdbBvEVf=-%Z9^H8?9;6V=Ire+U;O#9$HvNbzv|*'
    'E3e^dF@!|fm1SWF|En#_I<Y)IJ*01^5WgRTp_E<i=CHMm9^rbfttAH;^@r_~1Hb)2n~n;cSJwZYYZRmFfi;XCfYUe`NLbw-VKnRL'
    'obNkPg8=cv_#P^Iv0bx$c_HR8v`9(3hxW*%CwpT9F&FjhAoKz3#0?}Ny?ZgiEkM|2Am)hTa$KuJX6CdI`Y;Zg213<}LexNOewPr)'
    'K&vaG9I((@cV=}(Wh_Sj)Y?L?)Qf}Eb=-@nT1#_<K-pR^h-o{!&qm=&qgn{LV{$dYIOm*fAvAHm^cf*vc9ny|D<$_7V@Q&510jv`'
    'ITrTSKF5M&je~}P*7#}N)fWmi2CIeEXdJ=S#99FxYp#V>&z2_TK&X-8aCKkNS@|kNwUoMlkzIK3FRn9juI{tfzOYL}YoNBa-M%xS'
    'mFm?$g<9%LewBXsa!FO?Uqn~Mq0B;MZP}AcYwbnX>CP2(omOV_y|A-OF0SXS_L_6LS{;xpN^m`ZfftG&SX_m6jb#K=VJ6q)QG<JH'
    'g?j&bF=~F6ytQzS59CmaWWs^ycW0X(WEhupy<X5p<?Hn|JEobg*Bg`0xL#-DQ0MhJ9HKF<*IBM}@vn14n6>)X*-Nf8hX<v<Y1fnV'
    'xOx?dZQJV54n!GJJHnW?2EQ|M>x}LwTEho+MD{gFooK){cDux*23+;SAoL(|@QLulf|ccMUavC>f+iOOYQ1B*abTeYs2UD9&`*cd'
    '-0KJjd&tqfK2X9YG|F)${eo*gStGSy;Cekv$zi~?pI9KRdBBO5J+B&ZAWG{z=#U0%q&a;?t1i~}b6_%HWPq+YfH};eYid{xnmoFu'
    ';XYfrQYa9^=Dbo^<9dY9vPak88Ua3!M|rj|pbZMqXU(m&szq0q9)S~|LswTDEAj5pi8dq@UototBSv50k)>p;6V31_>8>5FFIk$T'
    'Al;TjNnuvkW--H)OVp=B*DSHntIqOjur<?;D}~iT##(RNg(f;#@MsAz>-z95v`zqMe7dhQ1PrV5^?9MIg?dW9WQZOXTCa46&>k<8'
    'POb6a&<0w38BiB5^y($(j7Nt8;Zf2>P~y-v?~Qd*^JPHoy3pin2Yux_tVQ3(^yhW_y~YJ%_OU85UFfRysU^ap2zo~GC1d};Rv4*w'
    'M9tagnhw|EMs5aOJ$j){>M(;sUtF0rkFHjj>##O2bZv#J6!Z>V>*i{=E8PZ~Z*(n`vllVH4mu%>^fE3qp)st*muxmtsLeeqVd?q?'
    '#<4{!OwHchS0pCkb%v-ug{YGSG7pEYS$v_*eMMp>Tl>k<FLae*utqv`m1&{F)mh@KJ_lkmi<Z?B7Rr+EP|d5p&KA1Toi$$1MxNy`'
    '<WO-=*OKJn%D@f*sf&ZD#Sl{Va0@zD<#fSSaJdSCDrmtqTyRyE+E*BOM4i^!xM6lsF_&?{Me9WOtvzVFu<F!T)R1DhYL8{$$$T5u'
    'NBOj;c6_ZT*D|ZQNTiEQXyKugAc9K^BLG9xG=qnysJf-QELVkcc3h`eR0XAc=bs=V?~s<kz-)C^XC(^*SH5E{Fl+`4+}V91K^hmF'
    'IIgm*u<(o$P@-pWFcph9XnL6MSaW%GX_rJDtv*#;B1JtlmVU!UuvRn!Bf<oxBU_lBuqO0TJWR!|Dhb)bb*uX8rgI*+L?yx|(ZZd{'
    'F4hrT0h=mg!NrxNN!7k4dtWC_dxo_|Lv*^j(F;!z3|jGUhi$Q7(Mv7dl?Vm0a4vd!BB?cSp+;kmwL4fWp}4kk&A}R%h<U1mwQk4G'
    '$TIL+F?f1#nzFFyz;Qqmwy<bet8Jv^IdB&Pe277M;2D(VKwxR%y!qm6%q-lM_T-ph;7880Hbm|D%>VrN&;My`Wn?Y$*~-*oD$_(v'
    'd@hDqh{jMR977qVpkz#AqEzkC7^oof*PQbjgEZ=5921nG?V3o5Zz5f?AJGzDn-Y<Oi?u3guOz5ilMt4qZ3bd&K+3t`Gd~NECX0~I'
    '9Aq5(kGVDDFRPQ@yvFWFcfUCGv_^KM^8KBMGtEJ~8a6WoRDI^*5O<_o`pl2~D*`m1X_&N{YH3$PFs+tf+AO=YJ8tQ;OwzC$&k{+~'
    '#Uo9QXeBm7cI2m`FEcczR`;iU3?(!q`ZPljVd(1H4DmzMZa&VCHwv@%W;qywLv!?oZpaOT77XE|I>ca!4ScNUHN@;`4Kjl;nxU}2'
    '@YAEP=JSPXBmL>zo4&A?@aZwr{y-;&4$lXEV%~Kb_XoBzKIL<sZ`)d_tdq$OCy<?18mk61ve=|=bdp#tK2{DJy}XEHp>{S$`jSwh'
    'v-lpV0-_jwr#);x-|4sCaet^=&!Oy>YhlnVy<1w-)W81zDc-QJFg<bT*GMn$s7d0v>f#^A=W2?4{9d7WEap-Y+;b`WxpO&0OMWlK'
    'x-pki|K3ZqR>530V>wrlLS|D8)LHpluKiXvr9z%$N;RhJ<-QN9vX=WUr)=fEGOvwlp7skRntkTZB2A?jM(=fzt=qZA04<+u=I>JM'
    'HFMoN@lq)fLF~Dfw&+~55|?4FCG9%b1sk4lu4|Cw^|9iEsfo<XTqD`a=ena1E9ZKmBt)g~evd4VngQ5DvH|!2>E4C`P*y`Ld4aSI'
    'Nmhe?z<|?g02pK~832Z9%LkA(hfFHIidi+=kTJdha^BVsAmv=^2WVJ(U<UC4Y^|ia{c2}2U;O3zRuB6<DPF(+fhrHXjSpE{a>UaX'
    '$*7WwK@w+4m|yLyq=p))8Kkq76J6{@W{^3=LDHVk=0>uHE;cXaxf)1}$9uI;I_5fxg>bIBm;~o~$Q<swmN>beYb15ayw8eK&HFmg'
    'n*3PJhDlG<74y7^E7@E(tr6cfbdPH8Yiq!nJiP!@#3&Yk4$v$h^_T$|%+sd9=$Od@%uV9}386Jd;PwGs((w<-c}Qez0GenRpr8k`'
    'uP|p#`-+$@!2(b#vH`?Rv9E0E(gAoM4T1r%={4Dk%@ge_Y$>CCg$W6c;Q@GJSU^WF15hx|7hyaIGzBRM4g#koXN!=LPR1WX6=>Oh'
    'k(PG;27#hjszEv=I9axSi005}5tu98rX%7?x9OmI*LnFM%+<rDGqC#Asp0J$$dllk8w9!t$MJ(e#+=z8h(Z?B97IdZ=^&U19QY4}'
    'WLT081ECC$woq#$nzreRfzV&3;2;PH$(0L6x5SJFlJ4G>E5k0yu3XsX$c*Jc6@~1U6&z@)-3_D#s<_f)Cm?ec1Ce8OrAHwm3zl@|'
    'FBmw|v>pg+nmR4Ssa8V04@yC_nra~ohpUXi4zw2HiX_NDvUuqhLe^ZRnLZHaIKvh-WkI&6iNRXObP)D4(-jrkiDX&_+Uu<=s#Hh_'
    'kq-o|M>75cp)hR0m41#YzXk`&VbzuNIR|1>(4sAUhP@**l{CINkKL)1)d!kzJF0~$hBh3I4usON$*^I36B))f(&T@TtVWB?v7qa3'
    ')#kWnkG9QK4n)PYYI9t3!zx#^Iacia*ew|dv%RfE{~%`Rt&BbM8dg8u7FC+3)@@PiT!W<zThtaSx^`RCmi3e^YU9w<Fxq%d)Y5k$'
    '_$d~G4I_Qmftac~$CM9}&_(CT1Ib1-+2kiG`<`s_QyUzPI|qVk*u@9`Ah^(-DgJ|=6B(2I!78IjqMK3<#!iAcrkqY)P=hd6)MhZL'
    'Fbq~^ZwP&uHiE&}+$Mt|7GilV7e*<geNcrCTeledKAv-gVq=hMd#;;IaM#}8xrQ}Y%=OSZyEYQf_0*b~^ZP!=0$2zifXRPYV92`e'
    '02m4v`vi8vvi$vkBrUB0P{uld15&lXTKh}30GbV(?P~WqY_<$lnd%;-?n*R>76SK-))f1U#EaQhiq?wao?+RkwtPhb&uI~@ita5|'
    'CWwp&5jnykvLANoFz~9a94#)*mQZ$Y*`~9NecfBKsIxUDyUJ!ORfd(_rpyuruiGG^RN4}@XEinm13X5HFaTXWi~Zs1nT4*nuC#d{'
    '_Pe?qMA+PAPc>{_T}n_}9_BMBl?G|s9>gGU4T3EpQ(g<U4p|tXNFIbe7VDBhunUa#E2ac1_Dk7^HCG;4PGwtWme=Nb0$VlM)dr!='
    'uEyqLv0@O)Tx~j>$F#q(5T$l4FC`C30}DwpTOFj0QFIU`pZ-NDjeYXyd!v65C35n~BTCM;|825Gc29Ar>~6k@qFGe`;$wwlA(9`i'
    'CfJ@r&9b8uX*bn8-gy%Z`L@5v=^H!DW7R>N;#zbNMj0J{HXkG(7RU_@gd}OY<U2zb9~1_ny~1=)QSEWqr>4Xa82glQz7b&+Sso0{'
    'Nv`57e^}$xDX#Cq<a+@ca+zP9O$`09nmt(J9GE+vbq>ZpFUzFq!*bJk5&3FN-;@WYZS99uoh!Ak{jkn=lp@M|c!#K-8=_)|)8PYl'
    '_2NWtxvu1mT1!JJ4<e^H@?JC^1lfX4haaNO$AHe|eT~jHWj%f%ER(W-N@w`spbACSzo^C8KgBtJc!;i;JT%#{y0l~=Bg^UoVfo<;'
    'Au|tO`Xr|@(?P6WvgAIHMCaW>9A{-Ve<1oq@(@lCnyVa$w7I$*_qnY(2(diNyn*Cmz?DlxT3>~d9{NIvNE>|e>j2ZIPhN*1S5(ez'
    ';$;~KHIRQ%o@4w6iAd`U0g+bfWCO{!ihoh2?(Q2!qz$goICN}l_XDk?$qc?+D5J9bY>2cWxI#dr4ZidcX*IDMC@rYFiiSv=eBFyk'
    '8(kHONLyXGpb(bmIuk@%2}caHHup9Aa!ojOuJi~wTXIi9-D}f7m6$(W@-06+T>~L~^+ObC=nSr?=#0XZBb+?nCm`=dKVV?2iQsu4'
    '=xWI)4_7U9R|tq|**9&+P|r77m-xs(g=uf_Pp#6+CzOF!>9=2!0}UY8bJqMkM4mYi=cVS$1?Q_>PeHTmuCI#U7F}~7wH4FBKvhgJ'
    '2d&c2>`FhdaqzXeR>T>6FI*GcY`*)7td(6MCQPmBA&6enzX-d@*B4^d;XixAqVk_T(d{PpjcZT0<`>sj5d@2|W}vNDbdSYt1LB)f'
    '`>c@sv?-5pq5H)l>I@^}h0@cvMoHeKt@#0&|03HD1F{ycqYHC{0eKx-wieP4q#^KcWk6kKHHZQAEm$ENkOh970b;RWRccWr!f&yb'
    'FO{n1GvMAoidbltbsp{IS>Dgbvl*NsV}58t{K<;H*ZqTHu-L`mu_%&#xjb<wWUB4E&7!Pvaop)vd}hTv1qAa5$~=mwz1KTk)PwRH'
    'VNi+oYn9T~px7_3)uvo1YmU4}7*sp0TAP2CIxH<*^?*qPUPFULGqql(T;~~-<)Q|h>7`J{w>q<h3+QqzI^=XISNCkedsz*lA2~GP'
    's8mMc7Nw)e$$~?1k`pj{b?Cq`PQTJc&RJ<qkFq`@arLO2Ez~Pr7$G@EpDyYO2u=Q3HjzC;qIKxps84~@YtIvNVS~c$T4?npgXPiJ'
    'hS8-^1M7E@p{hY487y?V6q=-JYlG%ekcm+*)7MUe)w7OgzP$1(*DI2hl*+eJA6n!g2phEHrEVRHFkrVRD^MzEvky8%M^4bNEy@;p'
    'R8%eooyb=g+FZKp5XH(y>sgee+d`W|_h|$8OStKDAxD4wJP0nfr1^^JL9l7!h<6agrEJ*h>IW|b0Y41~$uzh7$7KG4rp92%b<ulU'
    'tclv~-$kw<w~_`M@{Zx3)A1QcR|nhY=jrm$)RTPqk~*-@H_6pYj1H4JL$;O&Lungu!DTQMx0rKStg`|Yp9k_$CS;4r2EMsGAc8ce'
    'EsH^FKx%I>8Kq}e2k=4$a#M?uHD`K@RUPwP`JjnR$j27zEDXWF%Sk_7dEj18nyZ81KX0umu6#u_p6;;(HFvstDY6vzeMkbRc)g2I'
    '1;(qzkgAO7%d)<s;7P|~n1EK_C!yBVT3sGh4j%otVFlk12w4nHSk4~9nhFJl#i(i=w^$5v#PnrBls)@!buULCv$}o?jVvOPHkf!g'
    '$ek=!(Jv48t{eqi{ZyU;vhSz35^2e|2YT-Yk=2e%t*fl~4&+<YHG)O8K>@#}((w&f6nBunEXX>!+Ri_T-A}>)u>~=vSmz<h#L73E'
    ';5#5Zb)ZD+UHU$QvOioyK6_L)`YccmWu~jx9y$~eWKVKzXHZD)1sRz`aZppRZgD7klHTqzOu2o%z9NZN$l=SPOblgfJS_@uszGPB'
    's4N;g>LG)6T(Ok7?Z>|rfv%X=+J)4?qFIg}X7wnYe4V1BMX{UCBSQ9YsQeAHJ+>&kqqWYhnF?1~U!P-83>Xg<)lgYOz&$HwQo%kg'
    'TriH^*C8Z%7;amUcOnNvGr{K5KOJR^*%0nnm~M#(Yi%JNEU)J4=n);f_q=&)D-Dd_h&4e(pQYF<>y%ji=g5)F>Mz4*iHX+gaah7x'
    'n7OE|{YUdz(h1l0Yz-a<w@0K|e3lH*^=!Sq604=Psb*<q>u_LHc@tuVg{NG0NA1!qEJvhrHfP`zw)~ZoqlGaLs!=1r!bJ>_ip`{j'
    's}|{jb(n=4QxW3H>R`^*Yq-?lpPusQJ(;--yjHadM?;+SIMW9+f7jULVE@24)T^sTB!@Y$jv8x{oW;S6rZra%WGDvKo}+5_Yv8p$'
    'P?8?xEBL^YU{{*n!RYF0openL7xrK+tl7!IRg&!0uPzuzudPBDuyA8BY_0l_FOPeca+SNw)5k~>R~;CCmvv1H*=MPb@9W!Lma>TD'
    '+q=uM@_DsKI<kZD;4vzCMhh2tVQnz2EZoFxY53aq@We%HjXsf%OIeH#T@%--M24t{4xU=cx=XtSm1M^5dR0qW3}^9Q*{D%u#Kdbb'
    'Fo%%UOHdK5ZP9xyXk+_$<+Na71h?xHJ%fXLl*9BcN~M9f5A@AVFfbir6&^1l7M^mlzK+h*!z_%sLnJh?9CELD4O)wZ5rOfk#ic!A'
    '`a%0|!NV-jEkPx*Fnh+eUqxnRVJ$)p14joVux~xfMApFgM`^tym2xn~>T3)~|FkL=*{p;2p>1{h@FwmoYqnK};i@-FRgaEv{us;{'
    'w)HlcIdtjQVCLmJAA^~XzWf=?9Io+aFmsr~$6&^=d}T26crAaKC!*-S931|?ePmt7u6+$(4)63ad^tSJ$MD7Q5nsy}%ZqzWUo1K6'
    'wSBQXqR0P;qvs^qcCm4`#G8UxXmxNTuZL#Sh=wpz?$Z)z<cjWP%owsvbyS(|h%v*_VyFnK6yBCHxs8v)va8~#gkMXUqj~)-WsLUp'
    'vy?F!(9crlXf}<djMZ2+udW<cGdZ_ApJo)5UQ+&=zgY3?WB+2MtB(PU5srQqFjh4BnZQ`d-Dd;iggT!QjFX0RFAAAX>LHsn!WSGd'
    'Nc2a#*RaK&J08OpvxR;QTkMYZHEi))smHLz?<F3?7B{(nhAn%R_}AY*)f=`{44UX^8j)27O@C=VS3?nt!gDnd3w&3YH&t_)bnyQ!'
    '<;CY*Rvq`>OR09xB@JtmQq7o4*>`-GkcCakMc#GJrHnhyW!JI$y{!9m{ap(AF0rIC#lZ8I$yZL*%_XW;`}tLe?{nQ`p7C9mZH)2N'
    '0K=%->nh8O?^>R{&2>$(yZEkA37Y(HRn^UxDr|=NRE5Ye`O`CcwbxOW6sI1e>?po#&PjBDx1VJEZJ28o#b~al)MVc^v9iWz-yy~('
    '3ONI0`FyYdNe%;4wnftd8Gm2~U@ttQ1u|v{2EhF+Ose?-*gBL0$S)=Iz5~cRumMKGm%ssX*ioiFpoo+l9urO>auP<Qse_EoQTmVy'
    'aZb^u!dI!{?bA9h0@((F(ua(+EdmZQrGCXX-iL_c%Oq94!5f%1q2hl~4C2yf3n3O%z^M<a@(l9EoZ667S8v#<UGG(C4Fe6iD0_oV'
    'sUr81cj8Sk8A;oh-fI!WIIlj}@|vNp@B;F|ZGjzQ=Kx7eCj(>&DlCv>;9>yz1F!(BB$q~)aO4088mZ9_ki^cu!fYV2-wO~eEffPF'
    'aCfiZ_p#Yr)H_@vY^RE^k+nY&A;utm+esXRco;6L$jQU!g{0i)HJ?Be2ElooeMS;Hd0;>F-*?c5gNV`|U6Zhdb``9+b*>GN3%T;('
    'ovIDrEVvVMZw=;6_tqdRk}V;@ce*PfJmVf*`zE<?vk10l(WawQf07@X7m-WDY7u#B$`%m|yjw(U5}OVb&0cIeIIENT_Cq*3%A1No'
    'nrL?xL2%-pfu#^^I(VWP!9FwOFUgj9=#*>A%tmGC+rObZqux9Ss=cA;l^?Rca;P>wghQcf<3nI>6q|C?xxQ2fX{X;EBr=D45eH+V'
    'xfe0%8O;_dX00>XK?nh+OCJ9_Gq|)EtTVW@ShHqyX<^PYqe}~qVAIu}n7h+eU!-SGSAW{*&a9YAAGEd+Xm|`H=R#rt90(VCQuH4P'
    'yFh8pKM2<tv%2I7**U9CUT)24Hv{1pfBOgdAdGe7pUXh&r8(S-RX%;(ix~ajmDNC~GUv<=!fYl)mwuN4TXGqQ41;9QU?T2_6ZK(I'
    'gv8*gHY>VFaCNI=@0ymQ!-~A3X@&cil%VN*T1@6&L8@&tr?GY5OldF~>q)h4W;za3&E+AB5IidzOrc*ww|Nv5H*}jv5raAmn@8yi'
    'mpQ7#RF>)9)l?v#;Rcffnqc3pA?|I4#T0l^zPJz8#uE$1VcQpt#YS%1wBcYaNK51DukCO#uKrq<&7P~jhAFrVBU1V>Egs0y3?{Ed'
    'Q9kUyc{FTCD$!ynkt6#RgB6AJ95#<G6FCtS4yNTNPM3$qa0)h$DYHLB+6L<wlCldr*yD@^iL(LwW_anzYCz824qRIq#lw^#z6BMh'
    '#e!X)kt4f{RL>V8sfx{kugHUzO?}g!*#WZOZmB-kU5iM29D~%qeLQDXeE@k!Ny_6z9;M1b<e|4X1Sx?>a3kj5Vp4R^WVw=Z2#w|u'
    '3DJ^8Q1<(05E;3=6n)s`h0lcI-cmgei&XjK?-t2Bc#A>gVSZSIEm&~RpvF(`83X~<r98H+qd_>2#%2(mfZ^yKL~$SOTQK*T7YrhD'
    'fGtm#1&Dn{Ry`wF1Z#|$ErLDFw7Kg9>hj_YT3neqgyK!zAZ`13HV9OJ;t&x5ibXgbH(Q4sO|gA8NZbaU2H|iTZ9Pvp4726ocv@Yp'
    'az4eYl0mSCaIG^HM#trj-Gk3-ihf|n4n{@IRXrXKa`z()yO()ExB<x?;?#Vl#ksk42XS(qwrLgrSMI?L6u04pg*ZU@9Ctt*pOzv#'
    '_!n6Ndvws;+AcebARY~_a%6y?T=K+o%>KnDyIKcf1&_;53$d8G_K8xzy3VOsEB%_w#>0v;Q`dTNdPrwJSNHgRDASD?cDglR(++my'
    '!_PYkW7r)8Ex|p7t#M-^8V5q_g1?qw`nwbt45@DdN3q<PRt=`HC1u*dnkak7jXo?v${0*A^I%o7sF)45x-_!Yu~(h%Qxj=DF0H<)'
    '5OL4mt%Wl~Rk?Z8_T>zCJXmV8dcfDYebe&&c!Oe9%NjFVvQf3Jp(X}t4>ERKu^jXJ7SvLTlXorGEmv)<WENsByq?0<>h%;ZJuYY!'
    'KVL6$oM;Y`2L$Lo7E9Wn`R5c`+~=SQ8&`U=o*y1lD6KgireIpgRSqU&X-yaglLHc;o&spq3)8M7IBdt(4lWP&Sh9w&SeB~<|E_!`'
    'cua0fyRXvCTx~9osz6WvJ6M$it}QKwats!e#n{?1Us`O)N2)6`{)8gxF@wPqjkxKvSbS)V7Q=It%oYs>-LW@UKDNMjn=1g*RR{2('
    '%hmhX^_4t*_uD~+e1}mupI$CdF>AurjWm2xxcXbra(;CX>W{g^fjD5hMnvAB<U9!3sRT@EOFADU`JD^~bAN~VM0na1sONwYXBtIQ'
    'hed~|CX(Ea4;68}HmNop%JQY4Yz|F$di+7LSNVOG9m?;sa)XMv$HQGGlpk180e+s|?lA7Bw-MMxDQe*^BaSE|0RvCcF6nwY%W|WX'
    'bi=6qO2a(1hHu)<Nj?&q+?*I#0_)PVf4abPi8WOJbb(<AoXZ7Ecw6gm@Yu#3@k-=zBrV>MgJq=}e_+^u>F4P!|Gu7HyG8k4CVHiX'
    '<#%VcAq$0Y#w@4OIYrd27UrxO5x^LDWX5ySe%QiQr`l4dgFnqF-aH<>X|apjrm^mWUDI-xWL>+k{65D>*IE`w{2oNJ81(koBe3mt'
    'u>67=PvruoXT6{7qEcNT-Xf$rHXyuGEr|}q0ZX|-e78szZ$Y^Wxu3*<aNbW6AzoIC280FG?=&;MI@<jtyOw@^rqsXrPE^vLmhNXY'
    '@bguBvZxw&x;yg6xS!oYbgz%ycD{GIikuPZ^<{W>Df3QY$aqQ)gDtA{JYC<mT?*XkZo~f}p}K|BW`EqBLq5s1`}B=Ym`9yveY?Ry'
    '-g`^ea+_z{e3l<gR)HN249m5Z9~e(k>Gx?E-1GNoPR{lB>Bc_qetNs!UOiTBBKK6P8k8@P)e}N-`07aVR8XdTQra8%o}eD(K-1j7'
    'mW$q_@UixW{IF;I2wZRM2;(zU`JXg5G-<KqvW0mT%{^v|4D1Hh|Mo`GK737qSdjP|k2{SfFOlX(l!wof<(Apqkhjq)2kGv{4p`C>'
    '3JHIMF4X$kFI{=as($svyrV##8#o_`(An<Hr(!N}#`HIGP^gO1?&4;7U|SOm&T-N+^S3RplW*Kg1QB-wZsxi%h!$XP6!FbRRFqVA'
    'qaj)!>%*@%#F|_;I!?IU4V|9m+P7S9tR5(b;j`xZM%~L=x{_*HqWU%nVBv0P_cD8|*O#}w6!roaIQ6qItzJVOy+aLkHxvqfG9f2_'
    'L+*~|fZXqIXwAlEmWFaSP&up}JIZu>qoW8-VSRt}d8~4>@u$D}Ji1~|YYw{Jm>emHD$@OpfeW^^Qwhv<?naY8*wwGD%*8=m`+%et'
    'G&f!kxl^Z^eaG<*p9s*0O4Kcrs8~A8%PKtlke5|>s2Yb=_z^8WR^dmHFs#DEQ828+PcB_Hx8M~>%YVjU84SZQm@1u7^u8oQqwIW1'
    'gjN&xk_fGC=phjr9m63J8accn5gwVlB@rI^x+M`FS-K+;9%1?;PX9#d-3Ze8==KRnAmkaDdeB!JdC$Wa97ag`@CA*4=Hm+*!OO=N'
    'G~yIP7<4j{<^?3(OGkzkjZoff&Q9Xs<@UV|v&A3zUap`$vAtYDdkXuwg6??nas|ys+HeKkR<~c<+~KykVm{VpwkG=5?6RqUeh0jx'
    'k=WhZ<_fwM{Ur<fmGfl_x;5gX3;JpDIKtk;`(J<mG*1|OqWC=yc3*qH{#<RE-+ZpxpIoCpS91IOT`|hel?asPGD6!sm)NtJOGUgp'
    'm-5JQF4@JKOPoKROFrAAoD_!pTt1d@?<MPixs-F{bBXW4bEyzy=2HB;bBWE5xs*rb?-DYeDF#+X<^%CvVoKE%Q2Sg;40A4V40tZP'
    'lqu(O$W-sUgf41YD2SBwUE;UHT*}MExoooV`z|NQX<m7@FzqWYpSi}az&3c0ZQ!|vHes6_nzwCp`LQt9Qj?r(oDG}Ov2C2TlPCa^'
    'x$bgYVLDM0`|9+f?HSqtLw?9kZwULVOiz3GeW!Ch1g_Jcw*N8Hh0-SXolcZw33-5*>~}iS!}a@sxxJ2^&ZJNtrld8>53TKA+uzs$'
    'YT2y6uTyEJwta91N3oq!F-i;|*M!6N)7`8GkTX}?8|A>%l(fs4sO^!8LTUTtkjK^?97FvsZ0*zmltw#1jE|RYgVfETKS)y8(rFOw'
    'Ytc&`gkw*R2GRBtt<*u}6C@j?ZdX_a!DX3LQU{UCCR^q%=Thi`z79HfT<{M`IuD2}{q?{cw;Jn16vm55xt~5LWxql2Wr=w8L$ad5'
    ';8y=b@GZfZE8|7Rc64%(BA;S}r2Y^cmzd{2MDC*r3;iKmd=?Bc<*PIvq~cGK5q=N_B4dsCkU<GqCO%|Jx>qeSUb^Jh&naOwWo}qN'
    'MH$h*ol@~w6?XZXW94oj7^KVjVm!!@D{sPSzR08(Y%~6E&ZNc^Zs40HbChR03vq6ZGA;l5ufnI|`uae1NaSIlMDrlqI8ct847fwZ'
    '>>ev&A`zs^>9Qi$B?C1o8&=GLy2w(!7-+~f3(V3Fn({V{bg+E=b{oF*H(t#)>TXXcmi)KHXowZlbKOLT-%(k1w4kIt^85Udt@gP_'
    'GjH!}tJo~Sq+{P;daUjVnZQ~AW$Lg1!ZP;?Q?1LEPn;IOt#+{hn-!aeqPF;=Zy)crs7V}CiwyaAw`EI+3|-;2mvxJ<M~^P)F0P#a'
    'hDQ=)zXG;f^$@FLo$gD**7REFrK=fe$k&sFq=4+MR^%FY*al16gROf?u4j|22TdF(ge)YhGWVi_gS*xyv}a5%`7Hlpu2SWviD2vo'
    's#-g2j#zNVoZXAtZJ*7tY~OA+t)d*OO-n%pviqPaCj-HD2(3BA)kI}lBjCV+w5As~P~^><)9``1X8vKzwVh5++m3Q3hMyKQ2>Y|v'
    't+D$;ayCoyAGF<E;#tdL($h|lu>nJ;Ww0neS@i0Isrz(EkPb$ABl+isT){MpjUAJbz$^w+$MqOezMz;d2SX4e&gQ}JroAxx9O6{;'
    'zS&|;a+XppMo9S-U0D+LwuupGu_jq-GFZm-TEgPgVhUEx4TCZF=%{$GD&IobjE?bjO<vQKe6S?HLL!@enB03az%0i1rtKEu#WdA2'
    '#0*vy`y{$N=EkDIs>IaUm9NT;ICk0wlgvt@xr6Dftd-!y8a|y9Rs%VH*wDM%TkVTYNp@o~SZANKPT9d?d**^ZaWIun@~{tsddq`-'
    'Twur7zztHP*@5fxRHd95$~SXX8SKF`_`q80_CH;pXk<IhZGzha4m7ryW(yuP?>*L^ZLj>Az0!m9J&@LfQyxSTFx+ML_pK?NzC~zO'
    'xwbP9MmXI+r8w*UDX4JKKPBR`hcta=2XQpfR`)<`_+_?xAa?vSSt!YAuX~Ck%9SIB6bb4Ll=1cEa!fcI7#>2ImVJ)&VE>JYorAW@'
    '2U3&{4=L=MD+Fe!-M=XBImsoT6-v{UOW`W~2W5%mT~UcJm4knZpn}aq2yKIZaS~6$K{y<cR>45B`0-HM!_h)`oC)rOa5+1hhZu{+'
    'L2`=X>kF%z;u}rUm*@(C=h&M4i%3g-C&zPa3$E_*Bc~9!2I}jy;9DEdvE6?o{6$s(1L4jF=QtL^X4AJeW}-8>q9Q-K`YICc5L}K>'
    '>K^x+AA}xJfhZ1y@uV+3L7d8TFRo!dnRP6r&E}{MlZm)523+!xlKUn}x|6RU1s%%%L+M`uwv)wnyn0s_SxuDczG7@^4UaWhYxs8+'
    'zqq;Y(B`-K@g#%L*8IH4cXZ#i;+C|`?m<ageAPz<FdEZOV2YC~iy%9-?pO}hgL-=UG)2yv*E}h99&}tcHzUTlCXKjdB)&GHT#E-k'
    '*md^JNHiQMp6|6($N_Y^=6qhv*JOk=1f{aC5P4wEetM8+&y0Hy2S#nnuk}W&-SFkyzQxn^`gWgtWh4T!pVc%A{Vr@00{M;}%MOfj'
    'fqYTBzDRN=#T>FAUxW#?1Nov>d@adick`n*D!@j&x}uyA@1QtlC6(vft1D`7hpQ_x4odRlo-<k$J=%dH`T72-sP5ZGu3bXqIJalN'
    'h*Ed>Tj1o7zIC)ob`m_QVA*}g6#dYw;L=0G%%DmBbfw1MPA4|1FxG^XvZ&^xIb-oC17hmzW6>h7#C14SyVjr;+@Oj{9p?1uYR4SQ'
    '^v^c!{n;HlRHP4WVk}y8cDTyWv}0GVHE7q~J~yB4kONHOg*jAvYE1zKh2Xb#=~u~cI+=34N;VY{wE2?Z&qqwi3r*UY`;s;GgA45*'
    'CC0<*Dh#_BUUcHXa~-&33wcmtFcAQ(J9O~uY}d0BBlFp1qWGa}ZinI=@bve<TkE;q!}i`Dgf)d=h<!dTOth<xa+Oscmnv+l35v^d'
    'Q{NXw4~!QEzqjBd-C)#lm(TKpag>IKWHI#oY|1RgF_Lj<F@}p=8W{|m8N?hG8?uq{n4%v0=h$?wjesj3yKY<*I*f24h%79I0|Vr|'
    '7L&g*|Gf$cF@k@W9bmgK_TI>{Eym^>Ik3gped8O^VA_6TRcJA}59{uG*^^IBRu*GZ&giw6g2-LZX<J@h`)Xf~w`_}bX|P?H*_l_u'
    '(^_m2*Dbla(%yXfZ`0;nRvQM>?mW1BwLOPFY%$F1qwkYgp|EXom=4h0)j{c^!MJzvQYH?&#k#_)xbk&ka0dTw$C*d*?`}Jh;a}GF'
    'FW^ALfU*t^*pInkDChLUXCwk6P70$Rc3ZsZ^U_Xgq1UrTA@0+aTib5yuiT^!O2Ma)o~Rf;H-&Impiftlv$X*EbR|10V_fM@MW9PQ'
    '-7L9Xm&Zce(A(<5KfArxr>h|}<FDnzcQb8N*4)^A?F6|QR}?Iw(tVZ23=L1v!D*l(z{9FeBK5^9VYN~lgm}{|d~iZG&C!2w6s1A3'
    'LXV5EJ@OAO>8pI?dmMI7?!WmG2Bq}hd?y|t`cJ<2ip#D4<jd6AM&BnTgHPde+q)l}&B0iw=zQUrIShQPUN{z|qsJY@_TY`>c;Si_'
    '>2P`lCepr~4cX<wiD>EYR7s~O$d<+P#>G^0_>}Qjy7R?GbKqGgOJMxrD5gf2vu%$n+DB7dEsGNXZQ<f!JDjC)Et)Ly7H5qg1a_Gh'
    'uJn5oyVl@%Nd})+Iq{e}a2?++T<y~3!NKBF&yTnR1Acf9;%*J8`y8(N9P=uFm#@J-rPZ}Kgaz<+J<oA$;X5XW#hLck41RrAhcB`4'
    'GU|n^Kg`yz^s|=6uoXWRhk7zX$ydI69t&daJ6zk0ut^XW*YXrvzVb!cyKp%&aX9^IY<Ck5#|_CE?N_^Wxpy6kzUOdEz!om4s>931'
    '+f{F!AUq47_w!Tbk$(+~<8NgQ%)2gJTM`+nJDkn@!pB`dvnwir&M^+BpNxzP3yTkVp&MBu28U0|lQm8)&cO?OwhPC{-TH`HFI=lk'
    '-a(uVF6Xr)Z+{9F*Gf|`VE4GTm}LuMEUxb=sa?+_s$F;vH=Y&!I?pQ|h?@&9^D4hw+YY(K^?23uL`C$twnas2p~dS?r(gYZRQ0Pe'
    '?s`VNuvXD<&4+_^aN*_ZSEFfs)gG>V``(sHO6l;uJ)hS&8qc<FUgLTPx>&h~t2`7O{OWIGXneJwenmLjg{OSg=hV1sdEU>fA8H!4'
    '_>|Y(ff3JzYkuf>x^Z|?{cr0LhnJ0y8`pRBa`ls`d5;C`dOqto(c9IZXI8)M{hH?|fmv21i4S7&rtvk#HBNW%5dP2C{|+Crwngd2'
    'wQHP`4?0}))r`@X|8++hk{Q4{1jBKyZT~(Pez^!KQ`W91J=m1tbyKvL@?hKE5IJ|vF~4ui52vib9hwvbwO=R}zO5(%gh87;=;QI('
    'qR0&9Cj1x_{}>8WZ&Ap^t7@iyR%h9Hmy8o>%?Pp_Dyve(m$WEcFf2Jds(=n7`7&_2tfeX9g+Uc%yWD7#1L`X`g%(`NUe9uRtfl#9'
    'i2#U;=kC!iJBSNK-4bfO%8M>#E$`E(D}Be>JzXd(i1u6-Rb0AUuG|!wE|>dRd{&2kwK4q9(CdW~O)Zst_XoUAmUtI<?^J^<D1BE8'
    '@)$LLaCv?ja$aunx>W*lC2n!eR2|RiS2xmmurMRK=910_zePTs9gS?gkn&ZDoYNFkz*mjvTI)uf7moEpiMd|o5uY5{Hfp)>I=9sk'
    'OvVZrUEVj~tQUnHzHVU8-U-ok-^fHS$?_8DZzzb=WVyd?Pz`J0`^}uwObYYLT<*WtsyNYTTsLr5h)vng4Ps1UWc_nP;h$vlblt$_'
    'mQWr)H{{Vg{|A|Oyg<$WAahZabNdf+r>7Cw>%JqsU_=Dg5i6xIzEQ1n3*CemA@+_KeXF_})*$W<l%2RL9;-orM{28eCv)1fcdA^o'
    'B|L5+baHoQ+IKiAxjPEk$DO+bEyz+8nf6tJhJ)QmRAk~Yx;w2a@Dz@EVEDK3-Ff)PbmipkbQ!mC2R6xdM<ae6pR&I*bOKsmxkkZt'
    'rzi|2ynyKQ8Im)vI~5X}zq3_1c`a7H)I$=8+)7Z(nL9J91O$4`#owu2N+v?%rR$Ek$+#XUz66gw&$=}gv_`j_eV9x~tmR0th9lM5'
    'ji7@#B=6TY%<!RK+pt4PKDJ?pyZhOOSr+VP8)o>X#j#DR<C-?dG#!rB_*sG(*4SqWW>{3m63j4-K1(pe<1v<ChR9<q!SX4!u>?C*'
    '9%l(=xjfYqd75YObWh<KUJd#gd&Sr5do$KvPCfRSdl@auW9~JlS9@GKkM8vy!|OWs_TLC&AJZ)>={s)TjX>|%Zh0}#XT0S%q5ax`'
    'j%)Kd?~UgWsoU-x9xJT%R8HTP@wLKo)9q)4<tCtGh4l=gfBpT_y%iSj^r6k~5z{FZ9%P;?yy-@B8DVprOIaqJOF0fdm-5hdF10~A'
    'mqZ{rmmJlKxkOT9E~mVtzn27NFz+^5@SIB-@SIDg8gq&7P;)u3*7+{+o;uBC)RydA%QNV?-n<ZVE&hkO7SF?6%TV52j~$-uyH<dS'
    'bIm#xOnK(EZ#viVcxjtUVQVdrWRPP3os}%0)!4SN6b2SZvaT`BE?+Gcm?Dpxo)E+pIY8OAGY9CR1DYmg_-B(#4ciOb0n#RR93XFZ'
    'YX;bij02R-#yCLTHYx{Dh+o@#q?NE8Mx=>md(gH<F~AhT!gQ)Ba>W6*-)P&hqDU175cMEgV3R2hfOw<Y&ZXV9?Oi*jrR|Q}W%mJC'
    '|LU|IG;iyYuSaRC?s||A*M)M}W+MmL>KThLblSANC~wY(=_FFk+kVvbjLDtIY>!9r59yED$BPtsTj;|gQ;uH@lD1OFAd1e;!Ra7<'
    '``0^28QV+zhbS<t{F#3UaUHQzILHpTH!Z>%!^!<aWS}#nMX<k{ri4|oo~J2cC4!OSNFJoiU+_Vi4u8|sPm_t&>=u~{J#3JsbXY#V'
    'J`7!(ph4-I8$}jL24S!z!VrDPc5PA&f*1^K-iM5xPB#eC3k>puh)*7-MMN|S24RNKVJv-}S7H`ZLiwS=oq>Te`V(9(wfrqU+aE#S'
    'P}ZWD2@F`?>+L`P-7;xmM6AC~eJ>C-xfp=BTGaxmlI$xSV%c$hK<)BEZ-AjOY=G^z`v6+|q6P3=6AZBTaP}SfsE)2^VgQ!tpvUpK'
    'fwsfpWFQTz>{6%IpxIeSgt+RUp`(O-aWk~CEtg`R<DS$&Y#^H}y$(6e*Hd`xL2Sir<9Gwf4L?({fjIo2fi)0=g-xTWQ_*9lgV+}0'
    '*xl4~)u^}MD9y5h4_Zt?&RzLor82Hv^{cXB#5+t1Y?ofv_zJ%7;jS6AylYOLs~*b=_34{^NO<Y;m5l*I-!{Dber1Qr_jYpMn^=KT'
    'a^IVx0$TenLgbhPH^yLHzO9GvN>Rof-C<qE9Ih<rl{uz6tSH2l%_E~QkkN<5ikvXH;VUBzWK{Wy8>Y30cNO*J!;nvN&UP4eigR9r'
    '5qWcAF1;$p3dN>ZY1%}H4U1t!QoDOj@!4dfaj>NHhAm4~82LJFSt>@sNxmFEOeU?V#qO}CxHk6PMl&Y)q&%2Hzqf45*ED}OdBT0C'
    ')usUNNFXf6IUB8&!Q`C=@4^S`vT0%=GuX}-w+0qN>^^KBos~YZZ#&r3I)MfC!CsdZ*(Uf}$6&!NQNs)3U`-)eU+^=T!KH36pj;(K'
    '10FjXM5+5w%&H`Jjr=^w+$>OourehXhxYM8lz~ClW_=+}qc{{b(9{9dLh@p<l@uQ|ArwRlA>AB4t&Fp};$Fn<w7k_H2(t+}p*Ij`'
    '^Wa{T#i_d9fe3cz3sGfd;0l3L-Q+);^>cT-585UL?!_H&z*mKYmf64hQtW-rZi;<zrF$v%zQP}hy-)L@*mn;~FzTynv*~m5X^K4F'
    's(=0AU;A=C{A>T@!@u@vKKyH6&WC^PJICf<_vpbYPM8ND{<VMo;a~ec2pyyaUnE6YYS9;7JNj0V`^+pW&^COJRoq1MjkbfbacRSs'
    'QzWDjeUUc9>>3zVZoXityZ$E7zpf+Zyb9kGy(IeXI`#_fUmx0ZPyhPV8VxDabwv@@>NU<KQCwB(dlTEQl%~%siXcwld*5}ij9vR^'
    '-=Stfz&ZV}Pg)_$)prwy5No(zO+C~_6(hsWC0NHdSz-24UX)N5YxM{YT~#F;QIAeE_&LhmbI9Y2-p9*teBrvIOEzX8{XUrX2<k`&'
    '<DfG;jc&oL00itIN2@O=0zaEn3$lWUieW**oV9p?%*!Gz84$hi`bwWsl6%%GqisEyt|xIoo9`#_J0SnO7KBKLZvh7md1LqGMEg<7'
    'RZi3aWnAS%f6>#GQSMvY>%fPi>oa;dx<1W^r0dgsSi1i8ho<Xae|ft8{g<fg(U+;~i~3P@uhx6Hx>uig$-4c5AGYrG^h?*hvV8fv'
    'SC%hf_iFQ(v3oV}OWCbgUwSyZ^XfPcY4=L|W$oUrziGQyNBelY{^^gn>(l<2yZ-5qx_edC$KAbZ_9O3JpZ~FUuTJ){cNu{xjDu&)'
    'geybW<EV#6QjjQz<Fc}g1><qqc`GoZ$2ni_;bHKe#ZIbPu-AT|9h?YOtKik+QY418>dS2B+!!2}#2V<y-IyYzt@Gga0BLSWyB8>N'
    'a5vr%1+~e&#B-<ZNfgEYeE##Gtgl&aGAt^I(MTa)@NTXt>P@Kig;`^gTE)SNTa3Ke!^mv-BoCwAscGI%GpS;xRxkKr)7<c;(~PTt'
    'FQ4Xq`XSU@S-y;#>vLX8%?)o(&7I{-s=1%uteSp3{nBc#I(d0D7yJ@yu5xc?4ayJ)Z)(l_fyJ%qH~f-ot}HjZrv5zr&}*)ey!@IA'
    'ehD^rhu938pMoEX&DCy)WAk(4CE46rd@P&0kG?dUpDy$9Y_6I(M4KzA!?dY)mA+J)yP96EO}aBbq?&$r*^gC|f9@b132P5Af9~MG'
    '0Mhi&06<V2)-mGlkcJLZe(ofsbX7Lh*B!z{7HviEJIF-wa36l|$QHX6JlObKhOW}JO4jxbmzS?nw<8^M>kwATed{n*WKe5weUugX'
    'D6+Q<XQj3K)<;@tSAvGMau>tUR_<aL-b%gl`iLtPFHS7?Exors=1LC3-!jw{IleHr3_~T~w+=-mUkMtHiY&R^t&gNqt`Z)WiiE)S'
    'mZ7P%aNRmQl`-yHA5o=U#V|}2vD)`NM^#yUOB(i1y)OQVQF*=mlcV$c_$Nm_bNDAmk74*HpW32q#l@$zxKtK9HzV172_{C;`4LQv'
    'r0x(*j3~?yOpMse5KPvN>j>>Xg2|C_IfBU%a#gu`vGOeWK0DH^he6^Fq%VWSo%~-0i8%@yhr#B|*B;Ng=Nz{^=k{E_z0SiD@n^V?'
    'CSo_ehbCh7Z-ypfH%d=dcHfisKiq7ct&p<vtI0<Mxi%Cp6T}bcLj`$z>A(K|8J-I={%HF3PhE_9LORy^d#OO~=Q6{0IG3U`e3vrz'
    'GPlQ$&wZ}9ht6}IB>FnnI`Nq6BEG=6-jUqSwHBgtJ-55ebFB(7#nr&A7D)02VSubf-h6)+y}$rFe2@XQ1nvOa$C(8-HQ)esQv(c8'
    'bg(nP_MmV8DeY~x@JgD=R(9dde4K*4+qT>RETRQ;$}+$XL1h4Db=$;j0uTcpU~DzFX%roXY^&_x-v@|_i|g8DXs2Wwrfl8xK_mim'
    'Es^WiJ0ApjQLyb9<y_4*h9YhR*Is>VkUwOHoUr97@^^1jmfNxDS{03U^394v1KW&Mj?<EBY2LCe+x3k7uBntwjV0-!k}2VO0i;_5'
    'xtJY4@-CL_2x_q0(X#jWA=08{gH$<5D;B|wUrwn%1ix=Yy*vmK$TcAvgtk!J^B38^D1$}hz|xeb%QIdvx%Vg+4JP+Kw%<XA49S}h'
    'G8H7%lxGAzW6CoWiKCkGOwHZZlxHgUYI2{7tx-+x>!d-IwO}FaAF$Rjkh)njpBA_G%GMl&@4nV8BtMI7I0#2{-R6iOL*6KR`etvD'
    'CGhHfAh`>~gT#U4@Q`5d2a-N+tpo;Ar|i=}RcR4t^@F-fzb2gn4LQjhrd$sfW8?#6Ia^7ChSSzTD-)iyHitCtwP{FI)?NVi^RNK?'
    'kYWKfpaCTQU~~2%oO?pD$@Z;Yu}IzSnhzqsLBZxNmqo=sBM&!F#7=QoJE{ziK1fovYRf3c$G+G}RDo#IV$?*1<uVWxWb6jYij|#g'
    'on(cvF82GjGnkni)V9Li)E&AM+!I+yY93pzrf|i>maA#Fy5!|Nrc7Jy1I1xYu05qv7~#Tj8yTy^P<b;eSWG?+i~RylE(>eLV-T%n'
    'wsJ737`n@sBYm2_@ep7v%;kacK!TEFF-1r&E)UjgIWe>t{#v)GkHPRHGhMz?TVr%>G2#;j*Zq?s5po_gn4&Fa-@VWYFU<8XgdRC3'
    'TRxc><lKhCh;E#_ZI6tIB_p*o7(QwjX7gA_J50-b_Z&npF4@*qo_a3ZeC2?G?XSb20~I%#6nrS7`?naeo~!Fu1;s$Fu3t%~h?xc)'
    '(swQhV#Gv;N$rH-&tR&T0p0arOyn6|!@;EC$vA*D7+wXl?CK8I#0nZV-+?)I9@FN#_G467u=zfRA!2bEun{)5u+OT!84xA`WXBIg'
    '+lz~9cD*?nFmHeB2Ye5DEVb>iAK=7Ma2CtYgGA*?+~(O|2qB~*G9L(bIT0wf9fTlaP{{fI2d$mRP{?EhiP78~CeH;dG8U60rnww+'
    '3{J8i`LHf|2r)PeCU5Y?W6aXb9Tr0<m}SFxupw+ZY-&1p&vBrVrJcc~5}_a2S`kAG_hk+wMSNjdkPSh|xp|N^8HtVswV1GWI}nN)'
    'ra>00bqg0A*hP}Mo|G%wkdtpexGg357L;r8;u~LE`BHu1*=(%MgKsc-+8*KR0Z9u-^35%$%WO0pNV?T`7PvlZ?eOJ9L!IRr*?<@#'
    'X8C2dAmQ$lY?e)9!njM_=N=IQ=GLy}<T#img|z5;jN<ydvf?I$pAMlIS5wuptx~E+=iYqj_rVm>iI83n#1|Dt&kKAkap)0$P5aX|'
    'J%=~RNUSt=9S+nXAq@{=lY{kv1=o3Lip}jnT+p-GbRa&}IP^LYs)S}=18za+=sqXK5NRCk9Ex0GO<z7Qi5x??K2;7US5052)V$1s'
    '78O;$;>yFJ)YoLjv8ZS=6DMvCRal5|RgI(x#BB5^u_-eiuPxg2EL$pv>RF5q9V*Y{<EqK6qh+?R=w`N;s~#jQXyN*bu_N_0pDq$u'
    '{0U@_!dO8x@4HO^uIcV~VyupF_dJ~0vrW4aVKbQI3c+_?`4`XqN?V@iMQr!IS|mz#&>rSom%`Q7QRJNzt}5j$n+OcqJ&a&rhJJNK'
    '&Sk`1DLza2A)IAg-2mb%6xgdDi25ECM8tPormoBx#r4s+=cy|Zm{SX`SL>9t=aj3H$=7)jQ^3JJD+=Y6HZD(BIpWpN#EHc{)ingB'
    'B65$br=hT4C*FKbFq5`z@|x(Im?%+|$g0;QC98>~$==N#9Kb8e20s=)JwCRU`7tgWTaQl+y9)W*-#`u-YtbC<ZYZ2>5PjL-AX?kn'
    '>auI~H)MG=Nz&cmn8FQAe*KLsOPYbJbbDjSSEiiR_{@josH1hPSNx43)?kX)cQ9XYfNd;w_Qni5&}T$c;%+1{=35<#zv6CaU$d&j'
    'f5(*Lb#7E&?T<*DFuJC^O-mo6u9W9L4@!nTVW;F_f&_MX@^>(yUA8Q+e>R+20&CjgWGzhimDOQtyWm3L-4btDy3Dd8Xj)uep0yTx'
    'T-4NoqYsB`@herrQHM(apCwLn_|)>%@A8Nk)O8T>xa8aNyX<l8k%y|%;TW;?l<!L0gwZVuvbZ8Rb$ONYc-=TBWQ!}@ERJu}g`)~z'
    '!>nKBVX_W&3t1g51En1i!{QUM^K3ijsl`cWO)htRGG5Z!5GtgHzcKe(6Ym>r$=7zV+(klRvgYR+?>3N}GS?wjyY7aBz-!96zgqSf'
    '3P*guAto*1UgOojknNy+4R?nmwivbvcZ;UI<s9Lst_&lf{oF}%X4lhCzdS1Z`Ex5O7<5;NnCq4-h1N1v`p>PbIKye&-?}MMYZeN4'
    'y}5=#Qdpri4%(GqDOI&mE64h4FhnUmYs5C=x~1?$Yx{%}=o%`Ll&$~6N8>eGg0>Dt)>+prrhqcCIBEXY*l|1&o!rGx)Tc@ymAf_y'
    '4%|{LNxnzjttw~96|(5vC{?C1b*zz9^L<M@q_ED3=_*E*fSryx!&Qu$#l0?Tmg{#hie&J$Y@wXHr3tI8<vZQgTc->_TIjgq^OH+v'
    'n6IN%W^>_hNmkhgYYDq6!m+%!rp87J5#LwWEdtqe6uF`MTV1h#)~y-H)ZLPjtD{ivS6*H5syY$JB_p)A@-7DcsPcVF-4CB7=`Kdm'
    'jEP}XzY|2H%PpKwUbkTTtXl==_17&~DXd#%`?$8Zx@IsU&Byz@h!KUH61U~oE!FC}Rolovw^TwRkzB<X2*uaL#gtv|TRR%iI*H#U'
    '9EuZ%v$CJs7(@cst#;SpP*^Aq*|O{Mw^&eSB8K;MYeuzu;%s+)m*QjSmW<`>t%qwc*I_K5R&m^vHIYf<f7Jb=ofwVaM>{d9q`1S!'
    'N2A(#-Hh~RbTsAB(i{zq(z9~@k5*zNkA_xqq>PqUV#JJwR?<p%RV$WOas-X_5j7quBbzoOP)xf(RxESKB1R^%qyBl>M@(Muk@vg)'
    'aQzWL>^4&b5Wi_m;=Ue79$S#25X*k!b7Cw%jr*^^f2OB&OgR=o3aX}p$%ey=QQk{2d(Cx`zlZNSZN=1gy){|q8d?S3yubIi#jXXS'
    '=nMu(Ixia_%bkD$6ez(0JGSHj#APb>Gj`xd10?wbFaRVPlc?Oij$l7Eh<NY;S<LBZ07WJX_Um_e3H$j9Tj0LGONVYNplDNMktQQ)'
    '`^8CGJo|-GlsRNmM-3wXLD79ROS8>g;UTK4yRmiFrV~ihZA(~-jy4u)S{yARYaZJO(j7LNPTSU5rq=gH+_nSlmTY6D^r(alf--EF'
    '+}9)^Rh?~M#j`WH>yVy?&Aqdco30nI8=0mK6~>lWUIrnm;H<W*pis1(XG(ECO?f5?tz-w^9NHmF+o7@oAXr3^9<DwX)H!V@i!x<$'
    '5OSL6IvyKY;=o!6IY;z^4F!|!=FkV2-d)F%@we;yctAspZK1BThVN~wT-hdH31lfRw+E6*ts5j&R{wcAXl~!|qkbJs#_Now4_c!X'
    '8B99RCK+T#(+kx}C`LRIJp4q>ocO+7|9gQocfvI(-xG*zpeoe%AY$qDZV>SUV3vG{bpO>pGxIjiKS<oZHmZX#R0+*O944764Kx&>'
    '(n4wPuWedMyRzy^PJboPz=0I|lkKd5)MKN45sN4J4m1#54@HuJkSW&eo<cNOUAY*1xw>*mY*!)6oNwf;mgTnoU@ZD;n;$*KN4Uxt'
    'byQ~h79-d-bVQ4xZi~JmgQD0ESCc`}-lwa|9VR?Phe=!J%AAVSRjw;2!s9xNxI8#Y7A&1?qsq{GxIC(Yk-G-V+koADN9HV7x~o&1'
    '`hmH|j`Eo6nzk^96!iZVBgpq~bzf%P?lKKlnI#cHSqzR~ffsnN#wuETFKa=<G}lHAm42D-+nS=wPuI~Drm0N#9StgUnXWAxj1c@^'
    'T5Liq3a%|X(HLuRZP}wRH-6%)@SYcl-=FDPy))NUs(*xNKsL7Qzdn$7e(e2N#bPj^iqH-C?0`8q!pzj3R+Cy|H1YF7ar@G-kR~>S'
    'Fs+3bW3vu}ejR(ugNc32ptG37)zLkdW!VR7(O?n>7l+9*8vdZgko8uduRN>Z{=s5MH5eoolY9hvt--KImfKf@DZX%R7HeXi_wKMJ'
    'L5Is%5r$XqvY1pk!Iwp*^5TsiOj3m8>n|!4Y?h-112V}@UmEtbSs{cih{7Q?Uq<%q3-pDQZZy&7EQo5Li*IZ}nhU!#*Y>g-@a2T7'
    '$_nqFl#i6?3lGn5olSk=GcJ_Gh;SfYV`1I8p2DFl_#$D#zYfCHKM6OZc3)1h2kP+U<e3HfX6u<Jr!NxnfVz$(u97i4sd7%^TAkjS'
    'eUTtcN(FE=62vPRlvxzNcNNP#S9>VT7JAhw$|Gc%zD<a{vO2f_*a>BNO%A@ed&=sgU4<w+&R^rqap6h$=~{KqGJ8X%-xrL?d?006'
    '5Eq9HxuZj|lw)7G=JS->gDQUe2vE)~%1I9+HIG)IYalvwtGO<8A0B01U{N%{(r-C*YmukVEh_+Bzf)i`#B$W3oF;M;3*Mkrv9dXf'
    'J5(Dm1Z5UwW}31~b0`9!8m~GNF|o>(nnjaPCLW6-vFPpkwkeuhy}oT~?-s9blcrVfXDrH+3_NZaak*l*I#@)n)~^r2oy-~_=y*NM'
    'K1CK(4jw$c_Mlg<U=y*b^X@DVcRF51E?Bcix~d=6{DSk{w{XrFBg{7k!`NJl-`$TOHX_u&Iub4)SEsvbFw66BOjpy;;p8#aKh2c2'
    'V9l5o#(b=#yYCK}n~l5kVns@<p1YfU3hWebJnh&C<>v)CnM`-BZw2=3EnmG}3hYFPtm_LNX;+Cm#?^DDJrmCQ;_Xj=o1?Wo<sgrj'
    'gLVriqE^&;KP`6;dC2Q1uEt*+tDdRJ*5OGmI%|?oT#JjfBNJGMBSc<3xXa<D#U-PeOl%%+n$hc>Z&oPxCjPj?hcp@6@20^Y4Mz%B'
    'zD2SIk(WKrl(?q!I~~qzv1!ldap)r3F5TmbX|FAU!x1K6F?W||q>YywXF`DKaODdrkug3loWnB#I{W<rh#CvrpxW;n9Gr^I9M=sg'
    'FGIh-If|FJrrUYH!EU7w4Kv>>o<5rI>X3{v5Gm+>gWf*tYP$Oijk5Eu^sVe{M5nkvM#|2#DsujOj+C9Ltx4dww@tO<L=}2>ED`Z='
    'V^i)L)$unE;w6mVw^rSiu(pIL{@h~9?JdCzyKZr?>wU@!=(@GGY^%;g8gdhDZ{Zz{TSJbt{jI56vB<>2516V1Q^?~k1{y@B?FMc6'
    'x>fKQpOUCu*GQuuty_Kkd>1k-ZYi*iza<$2E)q&?Kew<XPXxrgKbiS!-Rh#iT?3nuvHB)48}3_8B^**x`e7Wh@|xnkT(@-cNB5Dg'
    'Vo1MBSu$2_*DWa7>(<mh*iSJGp8-!l-NndT@=)VX2dHZ0kz4qwsES;XTQVBFZsAjK?XFt78wF)HhWa&@yGK=+HLP;tEBRZ<#1VXK'
    '+Z%Ta)0ee|aJ0IMK|nDm0qLi+DT*#q6Y=HzEv&HCytMkw-P!8Y>11uJekuxb#Ja`ta)kR9xv$cVdUt>(kI*<b`)OqzUSZ;mc@Lt7'
    'h?=O0>F1MWSg2d+{;q~OOign1aVLl<5?=sfzW7@cr{09gZg+e2u+2r*ihQ@1wA~fn^iSdYl;H^yn7fOvX=ciSbNT7L12)#WwfgT}'
    '_@M*~T=u*0BBxa*mU@?PHo1on>j-z}HAkVD2)=SR$|HADJGbwiQ~j=KeQO4fT5v5~m%KgCN6~u(=iA)BArKhz0k>LqpZ7lDd3nU='
    'M|95d&q>aeff0<=Z3~w7Iq}FyKh5uvf?3V)k$5@H?-6;`9k;*<w~~`=<>w%4POu8^<&LC?wH7k<4fWBLZY8tXh{{^u?<$LYL1U*B'
    'zCFTeBQ?#x{`L3Izx{vz?ce^(|NC$MD+=69E2$FK8|)kQ9}!hJe@I1)cLn*%`lHYoMXa{wuc{Ep{6!3iKeWhLKcdU#&mj-*Qp`g&'
    'kVg)hGU%8g0s-qX7WHak6esLl`CGC*glb$U#yh$NF6w4&WwJ<`Au$o-0-+>FOFf1@8H+8|BF69p-20RA8wzm1z^y3UOQ8;;Tpc_g'
    'u>X*T{3$%t<6U${*Dg3V&AZrZYMQ&y3Qf0*3^%s!0!yzvc6nve@)S3TAG1rF#W~+)&GM1EODdBVp2>9U@`QjvY$_TB7kL|fiY0;l'
    '{j86+Ok^$MQs{yJ*zhc*?azu4F2~MX!N}R}Ot_M2Tq9LISMLA$oJN^s?ymUr8m&cUyPWfbC=Xe?KSUb3i*xdAN27PE0;r%9Qp)lJ'
    'HpLt2G)2{<QFTCis%tlf2#0D6n1ypUh7Kb2siyq*R1!SRu<J-pMxPoITllG<{4{|$$9;FDEpOSKCvU&uyV@c65?pv!%sRjR^`}<a'
    't2;&uDECcqSBT6$qdK+xLLph!Fog;rH{WVFdO{5{*V>hlSsIfDfIL9c=jCt%1LL4C*FCff=x^2SD~_fhV0SqcVg746e&|v{Gt6~{'
    'W)pb{MbWS)7tVu}V7<U4(i8l<t%Zt9q@mI&>`;g-5coA8nL<>kUmVe=suhQ~vNl|mpyeUR%o~HUxQ4-M+eX`FMdpjUj;Whn!wmaf'
    'zi3c*?P8R=>lO{hQ?VM>PqoTt)mN#1>c~{7T(;~AMg5rTQ=Q0l%C1ZZl6CB=Bx0UeM@aAAl?88P+x_CM#3}c1?Wscf*px3ES-rqF'
    'pL16r3~z*SyZ*2<dx9!$<6CsiPwi!P5Lpe%_K=fOsZZ7IEzM@&#7%o^I|dIviXmzTxp7emwKQoFC?cO$JoR&lWD<Gu8e`O7+k8>V'
    'ub~QUbjb79j>RNH1a`x5_l~Ax(vVLWa_gFm<Y>0=eQ0e)k`F&kJ)N>m`Os0xWz;@!53)wPycKo2K#>~ysc_E2@#(fq^Iw-$FQBZ%'
    'i+s8&3;nL;9eQ`yvBE*uUBg+v7kB+)m7AWfS*0y_>Xse%d}<bFCiSUT_$=wE)g%#3eJZucL(5yIgwfsu7~3SA`y~y0>NAU8J9ceu'
    '>*es&rA&CU-s?#EIZ3ETVf78Exu&NUn;h6^SScDGv!;eROeFZWL+vFeW9X6yyTJ7hkR=mSwU2x+%YmVob~5<vvgHtWu1ms5%?~ZJ'
    'kC{Lf-JEMYh@*kTt1j0`%3C-ys!QaJ1hSNCTdt|gpb@9VODa!9h9#)2hC<~suU3su1t}^}`PLai{bSHS+9nb`wGH<s?y80al6F1k'
    'zIP=YCG%d85y3nigg|qOHnb~OE@<l0K_S?Fol{(zU9XXyLwT!JyV>;AX`N+H`P=1e*c;M5b{v7Ieau5TrswXO%tdx9?WxBhOVqa('
    '#d#fX9U}VKJiVb%9<OhB>W?B;t)${0;X85Hz5Kw+Hd&8~dQZqHEjn_Ujl1x*@gPq*vF<^Ukf<Pe%gL;WRjUMyjHGbid*>@3*cd&p'
    'AxH94JRNbs<rYj~2iSzI*3|ook0{f6<u8ep0t^g|K!WS#z5R-Mo+A-qqv=1|cm_ppM$@#ni;(%&xw0#2eV}hl`i6XZ?7l&);jp)>'
    's}e<c-ZiLr=6Tm2{?Y%Q+KVW;`%`y>klvkA)^pERZ73#1-8}@}ZKI!sU1JGtj#hD05-1QgTeDT`tWbGZRAC>b4HtX}#iZ9>10jyQ'
    'a_$;Ki`COJbHLSty0=5}%}u?EPmsMQ)>e|j@~s<%Jt$+}moIeW5p!S5YZESB@~%tyR9=N2Lwj||Hke;C`R>|>U>9VEKKD65KF-;P'
    'Rn3&@p$cyvho*iuv?aA2!$XGxNFuV;N>#fVg$pap7CC6PiVBw_JIAU4Bx+2A1X1>Sr10r$CnNLVo#?8`b>N1et4*r{Fk!S_6ueYC'
    ')c^MH|NDRa_cvN&Y~zb?){gV6WIQvyOyW(L-GAoy*|kueKcC=^%;QghM(Lva;dO@Z&)N^U^F!x8;z-!g-UIMjOWy~2?%%O^wvi2K'
    '%;xu{hbu>u`N_SN!z!GyoBV@iovr%%{{c6{G<p'
)

SHA256 = 'b8d298900b6c81c9442ce57c1f8ec596cabca743bfe718638a3c3580a09f726e'

def main():
 import hashlib
 raw=zlib.decompress(base64.b85decode(DATA))
 if hashlib.sha256(raw).hexdigest()!=SHA256:raise RuntimeError("snapshot projection mismatch")
 d=json.loads(raw);prior={tuple(x) for x in d['prior']}
 allclaims=[];nc=np=0
 for sv,b in d['benchmarks'].items():
  v=int(sv);caps={}
  for N,cap,c in d['expected'][sv]:
   num,den,profile,count=exact_min(N,v)
   if (den//num,count)!=(cap,c):raise RuntimeError("exact capacity mismatch")
   caps[N]=cap;nc+=1;np+=c
  for t,_,k,U,oldframe in b['rows']:
   old=max([v**t]+[p[4] for p in b['lows'] if p[0]==t and p[2]<=k]+[p[4] for p in b['rows'] if p[0]==t and p[2]<=k])
   ex=max([v*v-1]+[N for N,cap in caps.items() if cap<k-t+2])
   lower=(ex+1)*v**(t-2)
   if lower>U:raise RuntimeError("lower above cited upper")
   if lower>old and (t,v,k) not in prior:allclaims.append((t,v,k,old,lower,U))
 assert (nc,np)==(240,165294) and len(allclaims)==2475
 front={}
 for c in allclaims:
  t,v,k,old,L,U=c;key=(t,v,L)
  if key not in front or k<front[key][2]:front[key]=c
 print("t,v,k,table_lower,proof_lower,table_upper")
 for c in sorted(front.values()):print(",".join(map(str,c)))
 print("PASS",nc,"exact count certificates;",np,"partitions;",len(allclaims),"additional snapshot parameter rows;",len(front),"frontier comparisons")
 print("No exact global minima closed in these open table comparisons; external review pending.")
if __name__=='__main__':main()
