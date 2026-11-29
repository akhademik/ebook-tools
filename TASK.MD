tôi muốn làm thêm 1 definition để đóng từ txt sang epub:

- khi thấy nội dung trong txt bắt đầu 1 dòng riêng ko có gì trước và sau nó: ___
  thì sẽ chuyển nó thành 1 cái line breaker

------css and markup--------
/* breaker-1 */
.line-breaker-1 {
width: 80%;
margin: 1.6em auto;
text-align: center;
line-height: 0;
}
.line-breaker-1 svg {
width: 100%;
height: auto;
max-height: 28px;
display: block;
margin: 0 auto;
}

/* breaker-2 */
.line-breaker-2 {
width: 80%;
margin: 1.6em auto;
text-align: center;
line-height: 0;
}
.line-breaker-2 svg {
width: 100%;
height: auto;
max-height: 28px;
display: block;
margin: 0 auto;
}

/* breaker-3 */
.line-breaker-3 {
width: 80%;
margin: 1.6em auto;
text-align: center;
line-height: 0;
}
.line-breaker-3 svg {
width: 100%;
height: auto;
max-height: 28px;
display: block;
margin: 0 auto;
}

/* breaker-4 */
.line-breaker-4 {
width: 80%;
margin: 1.6em auto;
text-align: center;
line-height: 0;
}
.line-breaker-4 svg {
width: 100%;
height: auto;
max-height: 28px;
display: block;
margin: 0 auto;
}

/* breaker-5 */
.line-breaker-5 {
width: 80%;
margin: 1.6em auto;
text-align: center;
line-height: 0;
}
.line-breaker-5 svg {
width: 100%;
height: auto;
max-height: 28px;
display: block;
margin: 0 auto;
}

/* breaker-6 */
.line-breaker-6 {
width: 80%;
margin: 1.6em auto;
text-align: center;
line-height: 0;
}
.line-breaker-6 svg {
width: 100%;
height: auto;
max-height: 28px;
display: block;
margin: 0 auto;
}

/* breaker-8 */
.line-breaker-8 {
width: 80%;
margin: 1.6em auto;
text-align: center;
line-height: 0;
}
.line-breaker-8 svg {
width: 100%;
height: auto;
max-height: 28px;
display: block;
margin: 0 auto;
}

/* breaker-9 */
.line-breaker-9 {
width: 80%;
margin: 1.6em auto;
text-align: center;
line-height: 0;
}
.line-breaker-9 svg {
width: 100%;
height: auto;
max-height: 28px;
display: block;
margin: 0 auto;
}

/* breaker-10 */
.line-breaker-10 {
width: 80%;
margin: 1.6em auto;
text-align: center;
line-height: 0;
}
.line-breaker-10 svg {
width: 100%;
height: auto;
max-height: 28px;
display: block;
margin: 0 auto;
}

<div class="line-breaker-1" aria-hidden="true">
  <svg viewBox="0 0 320 28" fill="none" stroke="currentColor" stroke-width="1.2"><line x1="0" y1="14" x2="112" y2="14" stroke-opacity="0.65"/><path d="M112 14 C126 14, 130 4, 142 4 C152 4, 154 24, 144 24 C136 24, 138 10, 152 10 C160 10, 160 18, 168 18 C182 18, 184 4, 176 4 C166 4, 168 24, 178 24 C190 24, 194 14, 208 14"/><circle cx="160" cy="14" r="2" fill="currentColor"/><line x1="208" y1="14" x2="320" y2="14" stroke-opacity="0.65"/></svg>
</div>

<div class="line-breaker-2" aria-hidden="true">
  <svg viewBox="0 0 320 30" fill="none" stroke="currentColor" stroke-width="1.2"><line x1="0" y1="15" x2="132" y2="15" stroke-opacity="0.65"/><circle cx="132" cy="15" r="1.8" fill="currentColor"/><path d="M160 4 C164 10, 163 16, 160 22 C157 16, 156 10, 160 4 Z" fill="currentColor"/><path d="M160 19 C153 19, 146 14, 148 9 C151 9, 154 14, 158 18 M160 19 C167 19, 174 14, 172 9 C169 9, 166 14, 162 18"/><line x1="151" y1="21" x2="169" y2="21" stroke-width="1.5"/><path d="M160 21 L157 26 L160 24 L163 26 Z" fill="currentColor"/><circle cx="188" cy="15" r="1.8" fill="currentColor"/><line x1="188" y1="15" x2="320" y2="15" stroke-opacity="0.65"/></svg>
</div>

<div class="line-breaker-3" aria-hidden="true">
  <svg viewBox="0 0 320 26" fill="none" stroke="currentColor" stroke-width="1.15"><line x1="0" y1="13" x2="106" y2="13" stroke-opacity="0.65"/><path d="M106 13 Q132 13, 154 13 M214 13 Q188 13, 166 13"/><ellipse cx="143" cy="9" rx="5" ry="2.2" transform="rotate(-25 143 9)" fill="currentColor"/><ellipse cx="143" cy="17" rx="5" ry="2.2" transform="rotate(25 143 17)" fill="currentColor"/><ellipse cx="127" cy="9.5" rx="4.5" ry="2" transform="rotate(-20 127 9.5)" fill="currentColor"/><ellipse cx="127" cy="16.5" rx="4.5" ry="2" transform="rotate(20 127 16.5)" fill="currentColor"/><ellipse cx="177" cy="9" rx="5" ry="2.2" transform="rotate(25 177 9)" fill="currentColor"/><ellipse cx="177" cy="17" rx="5" ry="2.2" transform="rotate(-25 177 17)" fill="currentColor"/><ellipse cx="193" cy="9.5" rx="4.5" ry="2" transform="rotate(20 193 9.5)" fill="currentColor"/><ellipse cx="193" cy="16.5" rx="4.5" ry="2" transform="rotate(-20 193 16.5)" fill="currentColor"/><polygon points="160,8 164,13 160,18 156,13" fill="currentColor"/><line x1="214" y1="13" x2="320" y2="13" stroke-opacity="0.65"/></svg>
</div>

<div class="line-breaker-4" aria-hidden="true">
  <svg viewBox="0 0 320 26" fill="none" stroke="currentColor" stroke-width="1.2"><line x1="0" y1="13" x2="128" y2="13" stroke-opacity="0.65"/><polygon points="136,13 141,9 146,13 141,17" fill="currentColor"/><polygon points="160,4 171,13 160,22 149,13"/><polygon points="160,8 166,13 160,18 154,13" fill="currentColor"/><polygon points="174,13 179,9 184,13 179,17" fill="currentColor"/><line x1="192" y1="13" x2="320" y2="13" stroke-opacity="0.65"/></svg>
</div>

<div class="line-breaker-5" aria-hidden="true">
  <svg viewBox="0 0 320 30" fill="none" stroke="currentColor" stroke-width="1.2"><line x1="0" y1="15" x2="118" y2="15" stroke-opacity="0.65"/><path d="M118 15 C128 15, 134 9, 146 15 M202 15 C192 15, 186 9, 174 15"/><path d="M133 12 Q137 6, 143 9 Q138 13, 133 12 Z M187 12 Q183 6, 177 9 Q182 13, 187 12 Z" fill="currentColor"/><circle cx="160" cy="15" r="7" fill="currentColor" fill-opacity="0.12"/><path d="M160 11 C163 11, 164 15, 161 17 C158 19, 155 16, 156 13 C157 10, 162 9, 165 12 C167 15, 165 20, 160 20"/><line x1="202" y1="15" x2="320" y2="15" stroke-opacity="0.65"/></svg>
</div>

<div class="line-breaker-6" aria-hidden="true">
  <svg viewBox="0 0 320 28" fill="none" stroke="currentColor" stroke-width="1.15"><line x1="0" y1="14" x2="124" y2="14" stroke-opacity="0.65"/><circle cx="132" cy="14" r="1.5" fill="currentColor"/><circle cx="141" cy="14" r="2.2"/><path d="M160 3 L162 12 L171 14 L162 16 L160 25 L158 16 L149 14 L158 12 Z" fill="currentColor"/><path d="M154 8 L166 20 M166 8 L154 20" stroke-width="1"/><circle cx="179" cy="14" r="2.2"/><circle cx="188" cy="14" r="1.5" fill="currentColor"/><line x1="196" y1="14" x2="320" y2="14" stroke-opacity="0.65"/></svg>
</div>

<div class="line-breaker-8" aria-hidden="true">
  <svg viewBox="0 0 320 28" fill="none" stroke="currentColor" stroke-width="1.2"><line x1="0" y1="14" x2="116" y2="14" stroke-opacity="0.65"/><path d="M116 14 C126 14, 130 7, 140 9 C146 10, 148 18, 141 19 C136 20, 135 14, 142 13"/><path d="M204 14 C194 14, 190 7, 180 9 C174 10, 172 18, 179 19 C184 20, 185 14, 178 13"/><path d="M160 5 C165 10, 165 18, 160 23 C155 18, 155 10, 160 5 Z" fill="currentColor" fill-opacity="0.2"/><circle cx="160" cy="14" r="2" fill="currentColor"/><line x1="204" y1="14" x2="320" y2="14" stroke-opacity="0.65"/></svg>
</div>

<div class="line-breaker-9" aria-hidden="true">
  <svg viewBox="0 0 320 24" fill="none" stroke="currentColor" stroke-width="1.15"><line x1="0" y1="10.5" x2="128" y2="10.5" stroke-opacity="0.55"/><line x1="0" y1="13.5" x2="128" y2="13.5" stroke-opacity="0.55"/><path d="M128 12 C138 12, 144 5, 152 5 C158 5, 162 19, 168 19 C176 19, 182 12, 192 12"/><path d="M128 12 C138 12, 144 19, 152 19 C158 19, 162 5, 168 5 C176 5, 182 12, 192 12"/><line x1="192" y1="10.5" x2="320" y2="10.5" stroke-opacity="0.55"/><line x1="192" y1="13.5" x2="320" y2="13.5" stroke-opacity="0.55"/></svg>
</div>

<div class="line-breaker-10" aria-hidden="true">
  <svg viewBox="0 0 320 28" fill="none" stroke="currentColor" stroke-width="1.2"><polygon points="0,14 134,13 134,15" fill="currentColor" stroke="none" opacity="0.7"/><polygon points="320,14 186,13 186,15" fill="currentColor" stroke="none" opacity="0.7"/><path d="M160 6 C164 11, 164 17, 160 22 C156 17, 156 11, 160 6 Z" fill="currentColor"/><path d="M156 20 C149 19, 144 14, 146 10 C150 11, 153 15, 156 20 Z M164 20 C171 19, 176 14, 174 10 C170 11, 167 15, 164 20 Z" fill="currentColor" fill-opacity="0.35"/></svg>
</div>

mặc định sẽ là linebreaker 1, và thêm luôn ở mục chọn font khi đóng gói, sẽ có thêm mục chọn mẫu linebreaker, và trong preview chèn thêm default line b reaker ở trước cái quote 'to be or not to be'
