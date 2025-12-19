import { action, makeObservable, observable, reaction, runInAction } from 'mobx';
import { ApiHelpers, api_base } from '@/external/bot-skeleton';
import RootStore from './root-store';

export type TProDigitStat = {
    digit: number;
    count: number;
    percentage: number;
};

export type TProSubTab = 'Speedbot' | 'Manual' | 'Autotrading' | 'Bulk';
export type TProBotStatus = 'Idle' | 'Running' | 'Waiting' | 'Analysing';

export type TProBotLogic = 'Even/Odd' | 'Over/Under' | 'Fast Probability';

export type TProBot = {
    id: string;
    name: string;
    logic: TProBotLogic;
    symbol: string;
    ticks: 10 | 25 | 50 | 100;
    stake: number;
    stake_type: 'Fixed' | 'Percentage';
    status: TProBotStatus;
    trades: number;
    wins: number;
    losses: number;
    last_action: string;
};

export default class ProTraderStore {
    root_store: RootStore;

    @observable accessor active_sub_tab: TProSubTab = 'Speedbot';
    @observable accessor digit_stats: TProDigitStat[] = Array.from({ length: 10 }, (_, i) => ({
        digit: i,
        count: 0,
        percentage: 0,
    }));

    @observable accessor first_digit_stats: TProDigitStat[] = Array.from({ length: 10 }, (_, i) => ({
        digit: i,
        count: 0,
        percentage: 0,
    }));

    @observable accessor ticks: number[] = [];
    @observable accessor sample_size = 100;
    @observable accessor is_loading = false;
    @observable accessor symbol = 'R_100';
    @observable accessor current_price: string | number = '0.00';
    @observable accessor last_digit: number | null = null;
    @observable accessor is_connected = false;
    @observable accessor markets: { group: string; items: { value: string; label: string }[] }[] = [];

    @observable accessor stake = 1;
    @observable accessor stake_percentage = 2;
    @observable accessor use_capital_percentage = false;
    @observable accessor take_profit = 10;
    @observable accessor stop_loss = 10;
    @observable accessor martingale_enabled = true;
    @observable accessor martingale_multiplier = 2;
    @observable accessor anti_martingale_enabled = false;
    @observable accessor total_profit = 0;
    @observable accessor session_profit = 0;

    // Strategy States
    @observable accessor consecutive_even = 0;
    @observable accessor consecutive_odd = 0;
    @observable accessor dominance: 'EVEN' | 'ODD' | 'NEUTRAL' = 'NEUTRAL';
    @observable accessor analysis_threshold = 65;

    @observable accessor bots: TProBot[] = [];

    constructor(root_store: RootStore) {
        makeObservable(this);
        this.root_store = root_store;

        reaction(
            () => this.root_store.common?.is_socket_opened,
            is_socket_opened => {
                this.is_connected = !!is_socket_opened;
                if (is_socket_opened) {
                    this.fetchMarkets();
                }
            },
            { fireImmediately: true }
        );

        reaction(
            () => this.root_store.app?.api_helpers_store,
            api_helpers => {
                if (api_helpers && this.is_connected) {
                    this.fetchMarkets();
                }
            }
        );
    }

    @action
    updateDigitStats = (last_digits: number[], price?: string | number) => {
        if (!last_digits || last_digits.length === 0) return;

        const stats = Array.from({ length: 10 }, (_, i) => ({
            digit: i,
            count: 0,
            percentage: 0,
        }));

        last_digits.forEach(digit => {
            if (digit >= 0 && digit <= 9) stats[digit].count++;
        });

        const total = last_digits.length;
        if (total > 0) {
            stats.forEach(stat => {
                stat.percentage = (stat.count / total) * 100;
            });
        }

        this.digit_stats = stats;
        this.ticks = last_digits;
        this.updateFirstDigitStats(last_digits);

        if (price !== undefined && price !== null) {
            this.current_price = price;
            const price_str = String(price);
            const match = price_str.match(/\d$/);
            if (match) {
                const current_digit = parseInt(match[0]);
                this.last_digit = current_digit;

                if (current_digit % 2 === 0) {
                    this.consecutive_even++;
                    this.consecutive_odd = 0;
                } else {
                    this.consecutive_odd++;
                    this.consecutive_even = 0;
                }
            }
        }

        this.calculateDominance();
    };

    @action
    updateFirstDigitStats = (last_digits: number[]) => {
        const stats = Array.from({ length: 10 }, (_, i) => ({
            digit: i,
            count: 0,
            percentage: 0,
        }));

        last_digits.forEach(digit => {
            const firstDigit = (digit + 1) % 10;
            if (firstDigit > 0) stats[firstDigit].count++;
        });

        const total = last_digits.filter(d => (d + 1) % 10 > 0).length;
        if (total > 0) {
            stats.forEach(stat => {
                stat.percentage = (stat.count / total) * 100;
            });
        }
        this.first_digit_stats = stats;
    };

    @action
    calculateDominance = () => {
        let evenCount = 0;
        let oddCount = 0;
        this.digit_stats.forEach(s => {
            if (s.digit % 2 === 0) evenCount += s.count;
            else oddCount += s.count;
        });

        if (evenCount > oddCount + 5) this.dominance = 'EVEN';
        else if (oddCount > evenCount + 5) this.dominance = 'ODD';
        else this.dominance = 'NEUTRAL';
    };

    calculateProbabilities = () => {
        let even = 0;
        let odd = 0;
        let over = 0;
        let under = 0;
        let total = 0;

        this.digit_stats.forEach(stat => {
            total += stat.count;
            if (stat.digit % 2 === 0) even += stat.count;
            else odd += stat.count;

            if (stat.digit >= 6) over += stat.count;
            if (stat.digit <= 3) under += stat.count;
        });

        const safeDiv = (num: number, den: number) => (den > 0 ? (num / den) * 100 : 0);

        return {
            even: safeDiv(even, total),
            odd: safeDiv(odd, total),
            over: safeDiv(over, total),
            under: safeDiv(under, total),
            total,
        };
    };

    @action
    fetchMarkets = async () => {
        if (!ApiHelpers.instance) return;
        try {
            const symbols = await (ApiHelpers.instance as any).active_symbols.retrieveActiveSymbols();
            runInAction(() => {
                if (symbols && Array.isArray(symbols)) {
                    const groups: Record<string, any> = {};
                    symbols.forEach(s => {
                        if (s.is_trading_suspended) return;
                        const market_name = s.market_display_name || s.market;
                        if (!groups[market_name]) groups[market_name] = { group: market_name, items: [] };
                        groups[market_name].items.push({ value: s.symbol, label: s.display_name });
                    });
                    this.markets = Object.values(groups).sort((a, b) => a.group.localeCompare(b.group));
                }
            });
        } catch (error) {
            console.error('Error fetching markets in ProTrader:', error);
        }
    };

    @action
    setActiveSubTab = (tab: TProSubTab) => {
        this.active_sub_tab = tab;
    };

    @action
    setSymbol = (symbol: string) => {
        this.symbol = symbol;
        this.resetStats();
    };

    @action
    resetStats = () => {
        runInAction(() => {
            this.digit_stats.forEach(s => {
                s.count = 0;
                s.percentage = 0;
            });
            this.ticks = [];
            this.last_digit = null;
        });
    };

    @action
    setStake = (val: number) => {
        this.stake = val;
    };

    @action
    checkBotTriggers = () => {
        if (!this.is_connected || this.active_sub_tab !== 'Autotrading') return;

        this.bots.forEach(bot => {
            if (bot.status !== 'Running') return;

            const probs = this.calculateProbabilities();
            let trigger = false;
            let contract_type: 'EVEN' | 'ODD' | 'OVER' | 'UNDER' | string = '';

            if (bot.logic === 'Even/Odd') {
                if (this.dominance === 'EVEN' && this.consecutive_odd >= 2) {
                    trigger = true;
                    contract_type = 'EVEN';
                    bot.last_action = 'Even Dominance + Odd Streak detected';
                } else if (this.dominance === 'ODD' && this.consecutive_even >= 2) {
                    trigger = true;
                    contract_type = 'ODD';
                    bot.last_action = 'Odd Dominance + Even Streak detected';
                }
            } else if (bot.logic === 'Over/Under') {
                if (probs.over > probs.under) {
                    trigger = true;
                    contract_type = 'OVER';
                    bot.last_action = 'Over probability dominant';
                } else if (probs.under > probs.over) {
                    trigger = true;
                    contract_type = 'UNDER';
                    bot.last_action = 'Under probability dominant';
                }
            } else if (bot.logic === 'Fast Probability') {
                if (probs.even >= this.analysis_threshold) {
                    trigger = true;
                    contract_type = 'EVEN';
                } else if (probs.odd >= this.analysis_threshold) {
                    trigger = true;
                    contract_type = 'ODD';
                }
            }

            if (trigger) {
                this.executeTrade(bot, contract_type);
            } else {
                bot.status = 'Analysing';
            }
        });
    };

    @action
    executeTrade = async (bot: TProBot | 'Manual', type?: string) => {
        const is_manual = bot === 'Manual';
        const status = is_manual ? 'Running' : (bot as TProBot).status;

        if (status === 'Waiting' || this.session_profit >= this.take_profit || this.session_profit <= -this.stop_loss)
            return;

        if (!is_manual) {
            (bot as TProBot).status = 'Waiting';
            (bot as TProBot).last_action = `Executing ${type || ''} trade...`;
        }

        // Calculate stake
        let current_stake = is_manual ? this.stake : (bot as TProBot).stake;
        const stake_type = is_manual
            ? this.use_capital_percentage
                ? 'Percentage'
                : 'Fixed'
            : (bot as TProBot).stake_type;

        if (stake_type === 'Percentage') {
            const balance = parseFloat(this.root_store.client.balance?.toString() || '1000');
            const pct = is_manual ? this.stake_percentage : (bot as TProBot).stake;
            current_stake = (balance * pct) / 100;
        }

        // Determine contract_type based on trade type
        const contract_type = type || 'DIGITEVEN';

        // Real trading via Deriv API
        try {
            if (!api_base.api) {
                console.error('ProTrader: API not initialized');
                return;
            }

            // Step 1: Get proposal
            const proposal_response = await api_base.api.send({
                proposal: 1,
                amount: current_stake,
                basis: 'stake',
                contract_type,
                currency: this.root_store.client.currency || 'USD',
                duration: 1,
                duration_unit: 't',
                symbol: this.symbol,
            });

            if (proposal_response.error) {
                console.error('ProTrader Proposal Error:', proposal_response.error);
                if (!is_manual) {
                    runInAction(() => {
                        (bot as TProBot).status = 'Running';
                        (bot as TProBot).last_action = `Error: ${proposal_response.error.message}`;
                    });
                }
                return;
            }

            const proposal_id = proposal_response.proposal?.id;
            if (!proposal_id) {
                console.error('ProTrader: No proposal ID received');
                return;
            }

            // Step 2: Buy the contract
            const buy_response = await api_base.api.send({
                buy: proposal_id,
                price: current_stake,
            });

            if (buy_response.error) {
                console.error('ProTrader Buy Error:', buy_response.error);
                if (!is_manual) {
                    runInAction(() => {
                        (bot as TProBot).status = 'Running';
                        (bot as TProBot).last_action = `Error: ${buy_response.error.message}`;
                    });
                }
                return;
            }

            const contract_id = buy_response.buy?.contract_id;
            console.log(`ProTrader: Contract purchased! ID: ${contract_id}`);

            if (!is_manual) {
                runInAction(() => {
                    (bot as TProBot).last_action = `Contract ${contract_id} placed!`;
                });
            }

            // Step 3: Monitor contract result via proposal_open_contract (already subscribed globally)
            // The result will be handled by handleTradeResult when contract settles
            // For now, we'll use a timeout to check the contract status
            setTimeout(async () => {
                try {
                    const poc_response = await api_base.api?.send({
                        proposal_open_contract: 1,
                        contract_id,
                    });

                    if (poc_response?.proposal_open_contract) {
                        const contract = poc_response.proposal_open_contract;
                        const is_win = contract.status === 'won';
                        const profit = contract.profit || 0;
                        this.handleTradeResult(is_manual ? 'manual' : (bot as TProBot).id, is_win, current_stake, profit);
                    }
                } catch (e) {
                    console.error('ProTrader: Error checking contract result', e);
                }
            }, 3000);

        } catch (error) {
            console.error('ProTrader execution error:', error);
            if (!is_manual) {
                runInAction(() => {
                    (bot as TProBot).status = 'Running';
                    (bot as TProBot).last_action = 'Trade failed';
                });
            }
        }
    };

    @action
    handleTradeResult = (id: string, is_win: boolean, stake_amount: number, actual_profit?: number) => {
        const profit = actual_profit !== undefined ? actual_profit : (is_win ? stake_amount * 0.9 : -stake_amount);

        runInAction(() => {
            this.session_profit += profit;
            this.total_profit += profit;

            if (id !== 'manual') {
                const bot = this.bots.find(b => b.id === id);
                if (bot) {
                    bot.trades++;
                    if (is_win) {
                        bot.wins++;
                        bot.status = 'Running';
                    } else {
                        bot.losses++;
                        bot.status = 'Running';
                    }
                }
            }

            if (this.session_profit >= this.take_profit || this.session_profit <= -this.stop_loss) {
                this.bots.forEach(b => (b.status = 'Idle'));
            }
        });
    };
}
