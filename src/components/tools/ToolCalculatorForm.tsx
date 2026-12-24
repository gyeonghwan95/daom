"use client";

import type { ToolCalculatorInput, ToolCalculatorType } from "@/lib/tools";

type ToolCalculatorFormProps = {
  calculatorType: ToolCalculatorType;
  input: ToolCalculatorInput;
  onChange: (input: ToolCalculatorInput) => void;
  onSubmit: () => void;
};

const inputClass = "form-control";

const labelClass = "form-field__label";

type FieldProps = {
  input: ToolCalculatorInput;
  setField: (key: string, value: string) => void;
};

function AmountField({
  id,
  label,
  placeholder,
  input,
  setField,
}: FieldProps & { id: string; label: string; placeholder: string }) {
  const raw = String(input[id] ?? "");
  const digits = raw.replace(/[^\d]/g, "");
  const n = Number(digits);
  // 큰 금액은 숫자만 보면 자릿수를 틀리기 쉬워 '3억 5,000만원'처럼 함께 보여 준다
  const eok = Math.floor(n / 100_000_000);
  const man = Math.floor((n % 100_000_000) / 10_000);
  const readable =
    n >= 10_000
      ? [eok ? `${eok.toLocaleString("ko-KR")}억` : "", man ? `${man.toLocaleString("ko-KR")}만` : ""]
          .filter(Boolean)
          .join(" ") + "원"
      : "";
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        placeholder={placeholder}
        className={inputClass}
        value={digits ? n.toLocaleString("ko-KR") : raw}
        onChange={(e) => setField(id, e.target.value.replace(/[^\d]/g, ""))}
        aria-describedby={readable ? `${id}-readable` : undefined}
        required
      />
      {readable ? (
        <p id={`${id}-readable`} className="form-field__hint">
          {readable}
        </p>
      ) : null}
    </div>
  );
}

function CountField({
  id,
  label,
  placeholder,
  input,
  setField,
  required = false,
}: FieldProps & { id: string; label: string; placeholder: string; required?: boolean }) {
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        placeholder={placeholder}
        className={inputClass}
        value={String(input[id] ?? "")}
        onChange={(e) => setField(id, e.target.value.replace(/[^\d]/g, ""))}
        required={required}
      />
    </div>
  );
}

function SelectField({
  id,
  label,
  options,
  fallback,
  input,
  setField,
}: FieldProps & { id: string; label: string; options: [string, string][]; fallback: string }) {
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <select
        id={id}
        className={inputClass}
        value={String(input[id] ?? fallback)}
        onChange={(e) => setField(id, e.target.value)}
      >
        {options.map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </select>
    </div>
  );
}

function FilingMethodField(props: FieldProps) {
  return (
    <SelectField
      {...props}
      id="filingMethod"
      label="신청 방식"
      fallback="paper"
      options={[
        ["paper", "등기소 방문(서면)"],
        ["eform", "전자표준양식(e-form)"],
        ["electronic", "전자신청(인터넷등기소)"],
      ]}
    />
  );
}

export function ToolCalculatorForm({
  calculatorType,
  input,
  onChange,
  onSubmit,
}: ToolCalculatorFormProps) {
  function setField(key: string, value: string | boolean) {
    onChange({ ...input, [key]: value });
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onSubmit();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {calculatorType === "inheritance-renunciation-deadline" ? (
        <>
          <div>
            <label htmlFor="situation" className={labelClass}>
              지금 상황
            </label>
            <select
              id="situation"
              className={inputClass}
              value={String(input.situation ?? "general")}
              onChange={(e) => setField("situation", e.target.value)}
            >
              <option value="general">가족의 사망을 알게 되어 내가 상속인이 된 경우</option>
              <option value="later-heir">앞 순위 상속인이 포기해서 상속인이 된 경우</option>
              <option value="minor-or-incapacity">상속인이 미성년자이거나 제한능력자인 경우</option>
              <option value="debt-found-later">빚이 더 많다는 사실을 나중에 알게 된 경우</option>
              <option value="unknown">언제 알게 되었는지 정확히 모름</option>
            </select>
          </div>
          {String(input.situation ?? "general") === "general" ? (
            <div>
              <label htmlFor="knownDate" className={labelClass}>
                상속개시 있음을 안 날
              </label>
              <input
                id="knownDate"
                type="date"
                min="1900-01-01"
                max="9999-12-31"
                className={inputClass}
                value={String(input.knownDate ?? "")}
                data-empty={input.knownDate ? undefined : ""}
                onChange={(e) => setField("knownDate", e.target.value)}
                aria-describedby="knownDate-help"
                required
              />
              <p id="knownDate-help" className="mt-1.5 text-xs leading-relaxed text-navy/70">
                사망 사실을 알고 그로써 내가 상속인이 된 것을 안 날입니다. 재산이 있다는 것을 안 날이 아니며, 사망일과
                다를 수 있습니다.
              </p>
            </div>
          ) : null}
        </>
      ) : null}

      {calculatorType === "inheritance-registration-deadline" ? (
        <div>
          <label htmlFor="deathDate" className={labelClass}>
            사망일(상속개시일)
          </label>
          <input
            id="deathDate"
            type="date"
            min="1900-01-01"
            max="9999-12-31"
            className={inputClass}
            value={String(input.deathDate ?? "")}
            data-empty={input.deathDate ? undefined : ""}
            onChange={(e) => setField("deathDate", e.target.value)}
            required
          />
        </div>
      ) : null}

      {calculatorType === "inheritance-registration-cost" ? (
        <>
          <div>
            <label htmlFor="propertyValue" className={labelClass}>
              시가표준액(공시가격) 합계(원)
            </label>
            <input
              id="propertyValue"
              type="text"
              inputMode="numeric"
              placeholder="예: 300000000"
              className={inputClass}
              value={String(input.propertyValue ?? "")}
              onChange={(e) => setField("propertyValue", e.target.value)}
              required
            />
          </div>
          <div>
            <label htmlFor="propertyType" className={labelClass}>
              부동산 종류
            </label>
            <select
              id="propertyType"
              className={inputClass}
              value={String(input.propertyType ?? "house")}
              onChange={(e) => setField("propertyType", e.target.value)}
            >
              <option value="house">주택(아파트·빌라·단독주택)</option>
              <option value="other">토지·상가·건물(농지 제외)</option>
              <option value="farmland">농지(논·밭·과수원)</option>
            </select>
          </div>
          {String(input.propertyType ?? "house") === "house" ? (
            <>
              <div>
                <label htmlFor="smallHouse" className={labelClass}>
                  전용면적 85㎡ 이하 주택인가요?
                </label>
                <select
                  id="smallHouse"
                  className={inputClass}
                  value={String(input.smallHouse ?? "no")}
                  onChange={(e) => setField("smallHouse", e.target.value)}
                >
                  <option value="no">아니오 또는 모름</option>
                  <option value="yes">예(85㎡ 이하)</option>
                </select>
              </div>
              <div>
                <label htmlFor="homelessSpecial" className={labelClass}>
                  상속받는 가구가 무주택이고, 상속으로 1주택이 되나요?
                </label>
                <select
                  id="homelessSpecial"
                  className={inputClass}
                  value={String(input.homelessSpecial ?? "no")}
                  onChange={(e) => setField("homelessSpecial", e.target.value)}
                >
                  <option value="no">아니오 또는 모름</option>
                  <option value="yes">예(무주택 1주택 특례)</option>
                </select>
              </div>
            </>
          ) : null}
          <div>
            <label htmlFor="propertyCount" className={labelClass}>
              등기할 부동산 개수(토지·건물 각각 1개)
            </label>
            <input
              id="propertyCount"
              type="text"
              inputMode="numeric"
              placeholder="예: 2"
              className={inputClass}
              value={String(input.propertyCount ?? "")}
              onChange={(e) => setField("propertyCount", e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="filingMethod" className={labelClass}>
              신청 방식
            </label>
            <select
              id="filingMethod"
              className={inputClass}
              value={String(input.filingMethod ?? "paper")}
              onChange={(e) => setField("filingMethod", e.target.value)}
            >
              <option value="paper">등기소 방문(서면)</option>
              <option value="eform">전자표준양식(e-form)</option>
              <option value="electronic">전자신청(인터넷등기소)</option>
            </select>
          </div>
        </>
      ) : null}

      {calculatorType === "real-estate-sale-cost" ? (
        <>
          <AmountField id="salePrice" label="매매가격(계약서 실거래가, 원)" placeholder="예: 350000000" input={input} setField={setField} />
          <SelectField
            id="propertyType"
            label="부동산 종류"
            input={input}
            setField={setField}
            fallback="house"
            options={[
              ["house", "주택(아파트·빌라·단독주택)"],
              ["other", "토지·상가·오피스텔 등"],
              ["farmland", "농지(논·밭·과수원)"],
            ]}
          />
          {String(input.propertyType ?? "house") === "house" ? (
            <>
              <SelectField
                id="houseCount"
                label="이번에 사면 세대 전체 주택이 몇 채가 되나요?"
                input={input}
                setField={setField}
                fallback="1"
                options={[
                  ["1", "1채"],
                  ["2", "2채"],
                  ["3", "3채"],
                  ["4", "4채 이상"],
                ]}
              />
              {String(input.houseCount ?? "1") !== "1" ? (
                <SelectField
                  id="adjustedArea"
                  label="사는 주택이 조정대상지역에 있나요?"
                  input={input}
                  setField={setField}
                  fallback="no"
                  options={[
                    ["no", "아니오(부산 등)"],
                    ["yes", "예(서울 등 지정 지역)"],
                  ]}
                />
              ) : null}
              <SelectField
                id="smallHouse"
                label="전용면적 85㎡ 이하인가요?"
                input={input}
                setField={setField}
                fallback="no"
                options={[
                  ["no", "아니오 또는 모름"],
                  ["yes", "예(85㎡ 이하)"],
                ]}
              />
            </>
          ) : null}
          <CountField id="propertyCount" label="등기할 부동산 개수(아파트는 보통 1개, 단독주택은 토지·건물 2개)" placeholder="예: 1" input={input} setField={setField} />
          <FilingMethodField input={input} setField={setField} />
        </>
      ) : null}

      {calculatorType === "company-establishment-cost" ? (
        <>
          <AmountField id="capital" label="자본금(원)" placeholder="예: 10000000" input={input} setField={setField} />
          <SelectField
            id="overcrowded"
            label="본점을 어디에 두나요?"
            input={input}
            setField={setField}
            fallback="no"
            options={[
              ["no", "부산 등 과밀억제권역 밖"],
              ["yes", "서울 등 수도권 과밀억제권역"],
            ]}
          />
          <FilingMethodField input={input} setField={setField} />
        </>
      ) : null}

      {calculatorType === "inheritance-court-cost" ? (
        <>
          <SelectField
            id="procedure"
            label="어떤 신고인가요?"
            input={input}
            setField={setField}
            fallback="renunciation"
            options={[
              ["renunciation", "상속포기"],
              ["qualified", "한정승인"],
            ]}
          />
          <CountField id="applicants" label="함께 신고하는 사람 수(미성년 자녀 포함)" placeholder="예: 3" input={input} setField={setField} required />
          <SelectField
            id="courtFiling"
            label="접수 방법"
            input={input}
            setField={setField}
            fallback="paper"
            options={[
              ["paper", "가정법원 방문·우편"],
              ["electronic", "전자소송"],
            ]}
          />
        </>
      ) : null}

      {calculatorType === "director-change-penalty" ? (
        <div>
          <label htmlFor="changeDate" className={labelClass}>
            임원 변경일(취임·사임·임기만료일)
          </label>
          <input
            id="changeDate"
            type="date"
            min="1900-01-01"
            max="9999-12-31"
            className={inputClass}
            value={String(input.changeDate ?? "")}
            data-empty={input.changeDate ? undefined : ""}
            onChange={(e) => setField("changeDate", e.target.value)}
            required
          />
        </div>
      ) : null}

      {calculatorType === "head-office-move-deadline" ? (
        <div>
          <label htmlFor="moveDate" className={labelClass}>
            본점 이전일(사업장 이전일)
          </label>
          <input
            id="moveDate"
            type="date"
            min="1900-01-01"
            max="9999-12-31"
            className={inputClass}
            value={String(input.moveDate ?? "")}
            data-empty={input.moveDate ? undefined : ""}
            onChange={(e) => setField("moveDate", e.target.value)}
            required
          />
        </div>
      ) : null}

      {calculatorType === "jeonse-deposit-timeline" ? (
        <div>
          <label htmlFor="leaseEndDate" className={labelClass}>
            전세 계약 만료일
          </label>
          <input
            id="leaseEndDate"
            type="date"
            min="1900-01-01"
            max="9999-12-31"
            className={inputClass}
            value={String(input.leaseEndDate ?? "")}
            data-empty={input.leaseEndDate ? undefined : ""}
            onChange={(e) => setField("leaseEndDate", e.target.value)}
            required
          />
        </div>
      ) : null}

      {calculatorType === "payment-order-fee" ? (
        <div>
          <label htmlFor="claimAmount" className={labelClass}>
            청구 금액(원)
          </label>
          <input
            id="claimAmount"
            type="text"
            inputMode="numeric"
            placeholder="예: 5000000"
            className={inputClass}
            value={String(input.claimAmount ?? "")}
            onChange={(e) => setField("claimAmount", e.target.value)}
            required
          />
          <label htmlFor="partyCount" className={`${labelClass} mt-4`}>
            당사자 수(채권자+채무자)
          </label>
          <input
            id="partyCount"
            type="text"
            inputMode="numeric"
            placeholder="예: 2"
            className={inputClass}
            value={String(input.partyCount ?? "")}
            onChange={(e) => setField("partyCount", e.target.value)}
          />
        </div>
      ) : null}

      {calculatorType === "real-estate-documents" ? (
        <>
          <div>
            <label htmlFor="transactionType" className={labelClass}>
              등기 유형
            </label>
            <select
              id="transactionType"
              className={inputClass}
              value={String(input.transactionType ?? "sale")}
              onChange={(e) => setField("transactionType", e.target.value)}
            >
              <option value="sale">매매</option>
              <option value="gift">증여</option>
              <option value="inheritance">상속</option>
              <option value="other">기타</option>
            </select>
          </div>
          <div>
            <label htmlFor="hasMortgage" className={labelClass}>
              근저당(담보) 유무
            </label>
            <select
              id="hasMortgage"
              className={inputClass}
              value={String(input.hasMortgage ?? "no")}
              onChange={(e) => setField("hasMortgage", e.target.value)}
            >
              <option value="no">없음</option>
              <option value="yes">있음</option>
            </select>
          </div>
        </>
      ) : null}

      {calculatorType === "rehab-income-debt" ? (
        <>
          <div>
            <label htmlFor="monthlyIncome" className={labelClass}>
              월 소득(원)
            </label>
            <input
              id="monthlyIncome"
              type="text"
              inputMode="numeric"
              placeholder="예: 2500000"
              className={inputClass}
              value={String(input.monthlyIncome ?? "")}
              onChange={(e) => setField("monthlyIncome", e.target.value)}
              required
            />
          </div>
          <div>
            <label htmlFor="totalDebt" className={labelClass}>
              총 채무액(원)
            </label>
            <input
              id="totalDebt"
              type="text"
              inputMode="numeric"
              placeholder="예: 50000000"
              className={inputClass}
              value={String(input.totalDebt ?? "")}
              onChange={(e) => setField("totalDebt", e.target.value)}
              required
            />
          </div>
        </>
      ) : null}

      <button
        type="submit"
        className="interactive-surface w-full rounded-xl bg-navy px-5 py-3.5 text-sm font-semibold text-white hover:bg-navy-dark sm:text-base"
      >
        계산하기
      </button>
    </form>
  );
}
