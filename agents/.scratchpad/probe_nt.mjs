// The user's officers example as dtab, dumped as NestedText, and loaded back to compare.
import { dump, load } from "nestedtext";
import dtab from "deltatab";
const source = ` Contact information for our officers
katheryn
	name Katheryn McDaniel
	position president
	address txt
		138 Almond Street
		Topeka, Kansas 20697
	phone
		cell 1-210-555-5297
		home 1-210-555-8470
	email KateMcD@aol.com
	roles
		, board member
margaret
	name Margaret Hodge
	position vice president
	phone 1-470-555-0398
	roles
		, new membership task force
		, accounting task force`;
const data = dtab.parse(source);
const text = dump(data);
console.log(text);
console.log("round trip:", JSON.stringify(load(text)) === JSON.stringify(data));
